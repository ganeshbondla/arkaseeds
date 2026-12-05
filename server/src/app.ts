import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { config } from './config';
import { errorHandler, HttpError } from './lib/http';
import { publicRouter } from './routes/public';
import { systemRouter } from './routes/system';
import { adminRouter } from './routes/admin';
import { renderPage, robotsTxt, sitemapXml } from './seo/render';
import { cache } from './lib/cache';
import { getCredit } from './lib/credit';

const here = path.dirname(fileURLToPath(import.meta.url));

function firstExisting(candidates: (string | undefined)[], file: string): string | null {
  for (const c of candidates) if (c && fs.existsSync(path.join(c, file))) return c;
  return null;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', Number(config.TRUST_PROXY) || 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com'],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'blob:', 'https:'],
          'font-src': ["'self'", 'data:'],
          'connect-src': ["'self'", 'https://www.google-analytics.com', 'https://*.google-analytics.com', 'https://www.googletagmanager.com'],
          'frame-src': ['https://www.google.com', 'https://maps.google.com', 'https://www.youtube.com', 'https://www.youtube-nocookie.com'],
          'upgrade-insecure-requests': config.isProd ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  // API
  app.use('/api/v1', systemRouter);
  app.use('/api/v1', publicRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'API route not found')));

  // Uploaded images (file names are unique, so cache for a year)
  fs.mkdirSync(config.uploadsDir, { recursive: true });
  app.use('/uploads', express.static(config.uploadsDir, { maxAge: '365d', immutable: true, index: false, fallthrough: false }));

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').setHeader('Cache-Control', 'public, max-age=3600');
    res.send(robotsTxt());
  });
  app.get('/humans.txt', (_req, res) => {
    const c = getCredit('en');
    if (!c) return void res.status(404).type('text/plain').send('Not found');
    res.type('text/plain').setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`/* TEAM */\n${c.text}: ${c.name}${c.url ? `\nSite: ${c.url}` : ''}\n`);
  });
  app.get('/sitemap.xml', async (_req, res, next) => {
    try {
      res.type('application/xml').setHeader('Cache-Control', 'public, max-age=3600');
      res.send(await sitemapXml());
    } catch (e) {
      next(e);
    }
  });

  // Built React app (production). In development Vite serves the client.
  // APP_ROOT is set by app.cjs in the bundled release (code lives in dist/chunks there)
  const root = process.env.APP_ROOT || path.resolve(here, '..');
  const publicDir = firstExisting([config.CLIENT_DIST, path.join(root, 'public'), path.resolve(root, '../client/dist')], '.');
  const templateDir = firstExisting(
    [config.CLIENT_DIST && path.join(config.CLIENT_DIST, '../template'), path.join(root, 'template'), path.resolve(root, '../client/dist')],
    'index.html',
  );
  if (publicDir) {
    app.use(
      '/assets',
      express.static(path.join(publicDir, 'assets'), { maxAge: '365d', immutable: true, index: false, fallthrough: false }),
    );
    app.use(express.static(publicDir, { index: false, maxAge: '7d' }));
  }
  if (templateDir) {
    app.get(/.*/, async (req, res, next) => {
      try {
        res.setHeader('ETag', `W/"${cache.version}"`);
        await renderPage(req, res, templateDir);
      } catch (e) {
        next(e);
      }
    });
  } else {
    app.get('/', (_req, res) => {
      res.type('text/plain').send('Arka Seeds API is running. Build the client (npm run build) to serve the website.');
    });
  }

  app.use(errorHandler);
  return app;
}
