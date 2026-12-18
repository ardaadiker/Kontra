import * as React from 'react';
import { CheckCircle2, ExternalLink, Eye, EyeOff, KeyRound, Lock, PlugZap, ShieldCheck } from 'lucide-react';
import * as store from '../lib/store';
import { useStore } from '../lib/store';
import { GitHubError } from '../lib/github';
import { Badge, Button, Card, Field, Input, LinkButton, Notice, PageHeader, Section, useConfirm, useToast } from '../ui';

const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new';

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-[15px] font-semibold">{n}</span>
      <div className="min-w-0 flex-1 pt-1.5">
        <div className="text-[15.5px] font-semibold">{title}</div>
        <div className="mt-1.5 text-[14.5px] text-text-secondary">{children}</div>
      </div>
    </li>
  );
}

const ReadOnly = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-11 min-w-0 items-center gap-2 rounded-full bg-surface-muted px-4 text-[14.5px] text-text-secondary">
    <Lock className="size-4 shrink-0 text-text-muted" />
    <span className="truncate">{children}</span>
  </div>
);

export default function SettingsScreen() {
  const mode = useStore((s) => s.mode);
  const err = useStore((s) => s.error);
  const cfg = store.getConfig();
  const [token, setToken] = React.useState('');
  const [show, setShow] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [problem, setProblem] = React.useState('');
  const toast = useToast();
  const confirm = useConfirm();

  const connect = async () => {
    setBusy(true);
    setProblem('');
    try {
      await store.connect(token);
      setToken('');
      toast({ tone: 'success', text: 'Bağlantı kuruldu. Artık değişiklikleri kaydedebilirsiniz.' });
    } catch (e) {
      setProblem((e as GitHubError).message);
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    const ok = await confirm({ title: 'Bağlantı kesilsin mi?', description: 'Bu bilgisayarda kayıtlı anahtar silinir. Yeniden kaydetmek için anahtarı tekrar girmeniz gerekir.', confirm: 'Bağlantıyı kes', tone: 'danger' });
    if (ok) store.disconnect();
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Ayarlar ve bağlantı" description="Panelin siteye kayıt yapabilmesi için bu bilgisayarda bir kez bağlantı kurulur." />

      {mode === 'live' ? (
        <Card className="p-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-success-bg text-success-fg">
              <CheckCircle2 className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[17px] font-semibold">Bağlı</div>
              <div className="text-[14.5px] text-text-secondary">Bu bilgisayardan yapılan değişiklikler siteye kaydedilebilir.</div>
            </div>
            <Button variant="secondary" onClick={disconnect}>
              Bağlantıyı kes
            </Button>
          </div>
        </Card>
      ) : (
        <Section title="Bağlantı kur" description="Bu işlemi bir kez yapmanız yeterli. Anahtar yalnızca bu tarayıcıda saklanır; başka bir bilgisayarda da kayıt yapmak isterseniz orada da girmeniz gerekir.">
          {err && (
            <Notice tone="danger" title="Kayıtlı anahtar çalışmıyor">
              {err}
            </Notice>
          )}
          <ol className="flex flex-col gap-6">
            <Step n={1} title="GitHub'da bir anahtar oluşturun">
              <p>Aşağıdaki düğme GitHub'ın anahtar sayfasını açar. Giriş yapmanız istenirse sitenin bağlı olduğu hesapla giriş yapın.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  <b className="text-text">Token name:</b> kontra paneli
                </li>
                <li>
                  <b className="text-text">Expiration:</b> 1 yıl (ya da "No expiration")
                </li>
                <li>
                  <b className="text-text">Repository access:</b> "Only select repositories" → <span className="font-mono text-[13px]">{cfg.repo}</span>
                </li>
                <li>
                  <b className="text-text">Permissions:</b> "Contents" → <i>Read and write</i>, "Actions" → <i>Read-only</i>
                </li>
              </ul>
              <LinkButton href={TOKEN_URL} target="_blank" rel="noopener" variant="secondary" className="mt-3">
                <ExternalLink />
                GitHub anahtar sayfasını aç
              </LinkButton>
            </Step>
            <Step n={2} title="Oluşan anahtarı kopyalayın">
              "Generate token" düğmesine bastıktan sonra <span className="font-mono text-[13px]">github_pat_</span> ile başlayan uzun bir yazı çıkar. Yanındaki kopyala simgesine basın.
            </Step>
            <Step n={3} title="Buraya yapıştırıp bağlanın">
              <div className="mt-1 flex flex-col gap-3">
                <Field error={problem || undefined}>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted" />
                    <Input
                      type={show ? 'text' : 'password'}
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && token.trim() && connect()}
                      placeholder="github_pat_…"
                      autoComplete="off"
                      spellCheck={false}
                      aria-invalid={!!problem}
                      className="pr-12 pl-10 font-mono text-[14px]"
                    />
                    <button type="button" aria-label={show ? 'Gizle' : 'Göster'} onClick={() => setShow((v) => !v)} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-text-muted hover:bg-surface-muted hover:text-text">
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </Field>
                <div>
                  <Button size="lg" onClick={connect} loading={busy} disabled={!token.trim()}>
                    <PlugZap />
                    Bağlan
                  </Button>
                </div>
              </div>
            </Step>
          </ol>
        </Section>
      )}

      <Section title="Site bilgileri" description="Bilgi amaçlıdır, buradan değiştirilemez.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Sitenin adresi">
            <ReadOnly>{cfg.siteUrl}</ReadOnly>
          </Field>
          <Field label="GitHub deposu">
            <ReadOnly>
              {cfg.repo} · {cfg.branch}
            </ReadOnly>
          </Field>
        </div>
        <div className="flex items-start gap-3 rounded-2xl bg-surface-muted p-4 text-[14px] text-text-secondary">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" />
          <p>
            Panel bir sunucu kullanmaz. "Kaydet ve yayınla"ya bastığınızda değişiklikler doğrudan GitHub'daki depoya yazılır; GitHub siteyi 1–2 dakika içinde yeniden kurar. Her kayıt geçmişte saklanır, yani yanlış bir değişiklik her zaman geri alınabilir.
          </p>
        </div>
        <div>
          <Badge tone={mode === 'live' ? 'success' : 'neutral'}>{mode === 'live' ? 'Kayıt açık' : 'Önizleme modu'}</Badge>
        </div>
      </Section>
    </div>
  );
}
