import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../../db';
import { ah, HttpError, parse } from '../../lib/http';
import {
  audit,
  clearSession,
  hashPassword,
  issueSession,
  publicAdmin,
  requireAdmin,
  verifyPassword,
  type AuthedRequest,
} from '../../lib/auth';
import { passwordSchema } from './schemas';
import { getCredit } from '../../lib/credit';

export const authRouter = Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many login attempts, try again later' } });

// Public: developer credit for the login screen and admin sidebar
authRouter.get('/credit', (_req, res) => {
  res.json({ credit: getCredit('en') });
});

authRouter.post(
  '/login',
  loginLimiter,
  ah(async (req, res) => {
    const { email, password } = parse(z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) }), req.body);
    const admin = await prisma.admin.findUnique({ where: { email } });
    const fail = () => new HttpError(401, 'Wrong email or password');
    if (!admin || !admin.isActive) {
      await verifyPassword(password, '$2a$12$abcdefghijklmnopqrstuuJ7aQ7K3VbW6uYb6x0b8kU5x8tQw2y3e'); // constant time-ish
      throw fail();
    }
    if (admin.lockedUntil && admin.lockedUntil > new Date()) throw new HttpError(423, 'Account locked for 15 minutes after too many failed attempts');
    if (!(await verifyPassword(password, admin.passwordHash))) {
      const failed = admin.failedLogins + 1;
      await prisma.admin.update({
        where: { id: admin.id },
        data: { failedLogins: failed >= 8 ? 0 : failed, lockedUntil: failed >= 8 ? new Date(Date.now() + 15 * 60_000) : null },
      });
      throw fail();
    }
    const updated = await prisma.admin.update({ where: { id: admin.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
    issueSession(res, updated);
    (req as AuthedRequest).admin = updated;
    await audit(req, 'login', 'admin', updated.id);
    res.json({ admin: publicAdmin(updated) });
  }),
);

authRouter.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

authRouter.get(
  '/me',
  requireAdmin,
  ah(async (req, res) => {
    res.json({ admin: publicAdmin((req as AuthedRequest).admin) });
  }),
);

authRouter.post(
  '/change-password',
  requireAdmin,
  ah(async (req, res) => {
    const { currentPassword, newPassword } = parse(z.object({ currentPassword: z.string().min(1), newPassword: passwordSchema }), req.body);
    const admin = (req as AuthedRequest).admin;
    if (!(await verifyPassword(currentPassword, admin.passwordHash))) throw new HttpError(400, 'Current password is wrong');
    const updated = await prisma.admin.update({
      where: { id: admin.id },
      data: { passwordHash: await hashPassword(newPassword), tokenVersion: { increment: 1 } },
    });
    issueSession(res, updated);
    await audit(req, 'password', 'admin', admin.id, 'Changed own password');
    res.json({ ok: true });
  }),
);

authRouter.post(
  '/logout-everywhere',
  requireAdmin,
  ah(async (req, res) => {
    const admin = (req as AuthedRequest).admin;
    await prisma.admin.update({ where: { id: admin.id }, data: { tokenVersion: { increment: 1 } } });
    clearSession(res);
    res.json({ ok: true });
  }),
);
