import { ForbiddenError } from '../utils/errors.js';

export const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    throw new ForbiddenError('Admin access required');
  }
  next();
};