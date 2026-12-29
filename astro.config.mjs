import { defineConfig, envField } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://orinocoaisolutions.com',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "frame-src 'self' https://cal.com https://app.cal.com https://challenges.cloudflare.com",
      ],
      scriptDirective: {
        resources: [
          "'self'",
          'https://cal.com',
          'https://app.cal.com',
          'https://static.cloudflareinsights.com',
          'https://challenges.cloudflare.com',
        ],
      },
      styleDirective: {
        resources: ["'self'", "'unsafe-inline'", 'https://cal.com', 'https://app.cal.com'],
      },
    },
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) =>
        !page.includes('/gracias') && !page.includes('/404') && !page.includes('/api/'),
      serialize(item) {
        const lastmod = new Date().toISOString();
        const pathname = new URL(item.url).pathname;

        if (pathname === '/') {
          return { ...item, lastmod, changefreq: 'weekly', priority: 1.0 };
        }
        if (
          pathname === '/servicios/' ||
          pathname.startsWith('/servicios/') ||
          pathname === '/agencia-automatizacion-n8n/' ||
          pathname === '/calculadora-roi/'
        ) {
          return { ...item, lastmod, changefreq: 'weekly', priority: 0.9 };
        }
        if (pathname === '/contacto/' || pathname === '/sobre-orinoco/') {
          return { ...item, lastmod, changefreq: 'monthly', priority: 0.8 };
        }
        if (pathname === '/blog/' || pathname.startsWith('/blog/')) {
          return { ...item, lastmod, changefreq: 'monthly', priority: 0.7 };
        }
        if (pathname === '/privacidad/' || pathname === '/terminos/') {
          return { ...item, lastmod, changefreq: 'yearly', priority: 0.3 };
        }
        return { ...item, lastmod, changefreq: 'monthly', priority: 0.6 };
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  env: {
    schema: {
      PUBLIC_CAL_URL: envField.string({ context: 'client', access: 'public' }),
      PUBLIC_FORM_ENDPOINT: envField.string({ context: 'client', access: 'public' }),
    },
  },
});
