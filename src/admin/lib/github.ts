// GitHub ile konuşan küçük katman. Panel bir sunucu kullanmaz: değişiklikleri doğrudan depoya
// tek bir "commit" olarak yazar; depo her değişiklikte siteyi kendiliğinden yeniden yayınlar.
// Anahtar (token) yalnızca bu tarayıcıda, localStorage'da durur.

const API = 'https://api.github.com';
export const DATA_DIR = 'src/data';

export class GitHubError extends Error {
  constructor(
    message: string,
    public status = 0,
    public kind: 'auth' | 'perm' | 'conflict' | 'network' | 'other' = 'other',
  ) {
    super(message);
  }
}

export type Conn = { repo: string; branch: string; token: string };

async function api<T = any>(c: Conn, path: string, init: RequestInit = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(API + path, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${c.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    throw new GitHubError('İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip yeniden deneyin.', 0, 'network');
  }
  if (r.ok) return r.status === 204 ? (undefined as T) : r.json();
  let msg = '';
  try {
    msg = (await r.json()).message || '';
  } catch {}
  if (r.status === 401) throw new GitHubError('Anahtar geçersiz ya da süresi dolmuş. Ayarlar sayfasından yeni anahtar girin.', 401, 'auth');
  if (r.status === 403 || r.status === 404)
    throw new GitHubError('Bu anahtarın depoya yazma izni yok. Anahtarı oluştururken "Contents: Read and write" seçilmeli.', r.status, 'perm');
  if (r.status === 409 || r.status === 422) throw new GitHubError('Depo bu sırada başka yerden değişti. Yeniden deneyin.', r.status, 'conflict');
  throw new GitHubError(`GitHub hatası (${r.status}) ${msg}`.trim(), r.status);
}

const enc = new TextEncoder();
const dec = new TextDecoder();
export function b64ToText(b64: string) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return dec.decode(bytes);
}
export function bytesToB64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export const textToB64 = (t: string) => bytesToB64(enc.encode(t));

export type Head = { commit: string; tree: string };

export async function getHead(c: Conn): Promise<Head> {
  const ref = await api(c, `/repos/${c.repo}/git/ref/heads/${c.branch}`);
  const commit = await api(c, `/repos/${c.repo}/git/commits/${ref.object.sha}`);
  return { commit: ref.object.sha, tree: commit.tree.sha };
}

/** Veri klasöründeki dosyaların blob kimlikleri (çakışma denetimi için). */
export async function listData(c: Conn, ref: string): Promise<Record<string, string>> {
  const items: { path: string; sha: string; type: string }[] = await api(c, `/repos/${c.repo}/contents/${DATA_DIR}?ref=${ref}`);
  return Object.fromEntries(items.filter((i) => i.type === 'file').map((i) => [i.path, i.sha]));
}

export async function readBlob(c: Conn, sha: string) {
  const b = await api(c, `/repos/${c.repo}/git/blobs/${sha}`);
  return b64ToText(b.content);
}

export async function whoami(c: Conn) {
  const repo = await api(c, `/repos/${c.repo}`);
  return { name: repo.full_name as string, canPush: repo.permissions ? !!repo.permissions.push : true, private: !!repo.private };
}

export type FileChange = { path: string; text?: string; base64?: string };

/**
 * Değişiklikleri tek commit olarak yazar.
 * `known`: panelin okuduğu sırada dosyaların blob kimlikleri. Başka biri aynı dosyayı bu arada
 * değiştirdiyse (kimlik tutmuyorsa) üzerine yazmadan durur — `force` ile yine de yazılır.
 */
export async function commitFiles(c: Conn, files: FileChange[], message: string, known: Record<string, string>, force = false) {
  const head = await getHead(c);
  if (!force) {
    const now = await listData(c, head.commit);
    const clash = files.filter((f) => f.path in known && now[f.path] && now[f.path] !== known[f.path]).map((f) => f.path);
    if (clash.length) throw new GitHubError(`Şu dosyalar bu arada başka yerden değişmiş: ${clash.join(', ')}`, 409, 'conflict');
  }
  const tree = [];
  for (const f of files) {
    const blob = await api(c, `/repos/${c.repo}/git/blobs`, {
      method: 'POST',
      body: JSON.stringify(f.base64 != null ? { content: f.base64, encoding: 'base64' } : { content: f.text ?? '', encoding: 'utf-8' }),
    });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha as string });
  }
  const t = await api(c, `/repos/${c.repo}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: head.tree, tree }) });
  const commit = await api(c, `/repos/${c.repo}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({ message, tree: t.sha, parents: [head.commit] }),
  });
  await api(c, `/repos/${c.repo}/git/refs/heads/${c.branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
  return { commit: commit.sha as string, shas: Object.fromEntries(tree.map((x) => [x.path, x.sha])) as Record<string, string> };
}

export type Run = { status: 'queued' | 'in_progress' | 'completed' | 'waiting' | 'pending' | string; conclusion: string | null; url: string; started: string };

export async function runFor(c: Conn, sha: string): Promise<Run | null> {
  const r = await api(c, `/repos/${c.repo}/actions/runs?head_sha=${sha}&per_page=5`);
  const run = r.workflow_runs?.[0];
  if (!run) return null;
  return { status: run.status, conclusion: run.conclusion, url: run.html_url, started: run.run_started_at || run.created_at };
}

export type CommitInfo = { sha: string; message: string; date: string; author: string; url: string };

export async function recentCommits(c: Conn, n = 8): Promise<CommitInfo[]> {
  const list = await api(c, `/repos/${c.repo}/commits?sha=${c.branch}&per_page=${n}`);
  return list.map((x: any) => ({
    sha: x.sha,
    message: String(x.commit.message || '').split('\n')[0],
    date: x.commit.author?.date || x.commit.committer?.date,
    author: x.commit.author?.name || '',
    url: x.html_url,
  }));
}
