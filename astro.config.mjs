// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Alt klasöre (ör. GitHub Pages: kullanici.github.io/kontra) yayınlanacaksa:
//   BASE_PATH=/kontra SITE_URL=https://kullanici.github.io npm run build
export default defineConfig({
  site: process.env.SITE_URL || 'https://kontra.example',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'ignore',
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  // yalnızca /admin (yönetim paneli) React ve Tailwind kullanır; site sayfaları etkilenmez
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
