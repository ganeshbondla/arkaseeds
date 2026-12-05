import { Router } from 'express';
import { prisma } from '../db';
import { config } from '../config';
import { ah, HttpError } from '../lib/http';
import { imageProcessingAvailable } from '../services/media';
import { retryPendingEmails } from '../services/mailer';

export const systemRouter = Router();

/** Health check: also the cPanel smoke test (DB + image processing). */
systemRouter.get(
  '/health',
  ah(async (_req, res) => {
    let db = false;
    let dbVersion = '';
    try {
      const rows = await prisma.$queryRawUnsafe<{ v: string }[]>('SELECT VERSION() AS v');
      dbVersion = String(rows[0]?.v ?? '');
      db = true;
    } catch (e) {
      dbVersion = (e as Error).message.slice(0, 200);
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(db ? 200 : 503).json({
      ok: db,
      db,
      dbVersion,
      node: process.version,
      imageProcessing: (await imageProcessingAvailable()) ? 'sharp' : 'browser',
      uptimeSeconds: Math.round(process.uptime()),
    });
  }),
);

function checkCron(token: unknown) {
  if (!config.CRON_TOKEN || token !== config.CRON_TOKEN) throw new HttpError(403, 'Forbidden');
}

/** Called by a cPanel cron job: retries failed emails and keeps the app warm. */
systemRouter.post(
  '/cron/tick',
  ah(async (req, res) => {
    checkCron(req.query.token ?? req.headers['x-cron-token']);
    const retried = await retryPendingEmails();
    res.json({ ok: true, retried });
  }),
);
systemRouter.get(
  '/cron/tick',
  ah(async (req, res) => {
    checkCron(req.query.token ?? req.headers['x-cron-token']);
    const retried = await retryPendingEmails();
    res.json({ ok: true, retried });
  }),
);
