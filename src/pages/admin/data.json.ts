// Panelin "demo" (bağlantısız) modda ve ilk açılışta kullandığı anlık görüntü.
// Bağlantı kurulunca panel aynı dosyaları doğrudan GitHub'dan, en güncel haliyle okur.
import works from '../../data/works.json';
import site from '../../data/site.json';
import videos from '../../data/videos.json';

export const GET = () =>
  new Response(JSON.stringify({ works, site, videos, builtAt: new Date().toISOString() }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
