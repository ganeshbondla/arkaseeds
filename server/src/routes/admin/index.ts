import { Router } from 'express';
import { requireAdmin } from '../../lib/auth';
import { authRouter } from './auth';
import { catalogRouter } from './catalog';
import { siteRouter } from './site';

export const adminRouter = Router();
adminRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
adminRouter.use('/auth', authRouter);
adminRouter.use(requireAdmin);
adminRouter.use(catalogRouter);
adminRouter.use(siteRouter);
