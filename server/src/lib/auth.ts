import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma, type Admin } from '../db';
import { config } from '../config';
import { HttpError } from './http';
import { randomToken } from './crypto';

export const SESSION_COOKIE = 'arka_admin';
export const CSRF_COOKIE = 'arka_csrf';
const SESSION_HOURS = 12;

export interface AuthedRequest extends Request {
  admin: Admin;
}

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 12);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export function issueSession(res: Response, admin: Admin) {
  const token = jwt.sign({ sub: admin.id, v: admin.tokenVersion }, config.JWT_SECRET, { expiresIn: `${SESSION_HOURS}h` });
  const secure = config.isProd;
  res.cookie(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: SESSION_HOURS * 3600_000 });
  // double-submit CSRF token, readable by the admin JS and echoed in a header
  res.cookie(CSRF_COOKIE, randomToken(18), { httpOnly: false, secure, sameSite: 'strict', path: '/', maxAge: SESSION_HOURS * 3600_000 });
}

export function clearSession(res: Response) {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.clearCookie(CSRF_COOKIE, { path: '/' });
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) throw new HttpError(401, 'Please log in');
    let payload: { sub: number; v: number };
    try {
      payload = jwt.verify(token, config.JWT_SECRET) as unknown as { sub: number; v: number };
    } catch {
      throw new HttpError(401, 'Session expired, please log in again');
    }
    const admin = await prisma.admin.findUnique({ where: { id: Number(payload.sub) } });
    if (!admin || !admin.isActive || admin.tokenVersion !== payload.v) throw new HttpError(401, 'Please log in');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const header = req.headers['x-csrf-token'];
      if (!header || header !== req.cookies?.[CSRF_COOKIE]) throw new HttpError(403, 'Security check failed, reload the page');
    }
    (req as AuthedRequest).admin = admin;
    next();
  } catch (e) {
    next(e);
  }
}

export function requireRole(role: 'SUPER_ADMIN') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const admin = (req as AuthedRequest).admin;
    if (!admin || admin.role !== role) return next(new HttpError(403, 'Only a super admin can do this'));
    next();
  };
}

export function publicAdmin(a: Admin) {
  return { id: a.id, name: a.name, email: a.email, role: a.role, isActive: a.isActive, lastLoginAt: a.lastLoginAt, createdAt: a.createdAt };
}

export async function audit(req: Request, action: string, entity: string, entityId?: string | number | null, summary?: string) {
  const admin = (req as AuthedRequest).admin;
  await prisma.auditLog
    .create({ data: { adminId: admin?.id ?? null, action, entity, entityId: entityId != null ? String(entityId) : null, summary: summary?.slice(0, 250) } })
    .catch(() => undefined);
}
