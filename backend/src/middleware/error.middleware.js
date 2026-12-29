import AppError from '../utils/AppError.js';
import { isHosted } from '../utils/origins.js';

const normalizeError = (err) => {
  if (err instanceof AppError) return err;

  if (err.name === 'JsonWebTokenError') {
    return new AppError('Invalid token. Please log in again.', 401);
  }
  if (err.name === 'TokenExpiredError') {
    return new AppError('Your session has expired. Please log in again.', 401);
  }
  if (err.type === 'entity.parse.failed') {
    return new AppError('Invalid request body.', 400);
  }

  switch (err.code) {
    case 'P2002': {
      const target = err.meta?.target;
      const fields = Array.isArray(target) ? target.join(', ') : target || 'value';
      return new AppError(`This ${fields} is already in use.`, 400);
    }
    case 'P2025':
      return new AppError('Resource not found.', 404);
    case 'P2003':
      return new AppError('Related record does not exist.', 400);
    default:
      break;
  }

  if (err.name === 'PrismaClientValidationError') {
    return new AppError('Invalid data provided.', 400);
  }
  return null;
};

export const errorHandler = (err, req, res, next) => {
  const known = normalizeError(err);
  const statusCode = known?.statusCode || 500;

  if (!known) {
    console.error('ERROR UNHANDLED:', err);
  }

  const body = {
    status: statusCode >= 500 ? 'error' : 'fail',
    message: known?.message || 'Something went wrong. Please try again later.',
  };

  if (!isHosted && process.env.NODE_ENV === 'development' && !known) {
    body.message = err.message;
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};
