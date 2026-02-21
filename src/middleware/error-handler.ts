import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ApiError } from '../types';

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: Record<string, any>;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: Record<string, any>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const requestId = req.headers['x-request-id'] as string || 
    `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Log error
  logger.error('Error occurred', {
    error: err.message,
    stack: err.stack,
    requestId,
    path: req.path,
    method: req.method,
    ip: req.ip
  });

  // Handle known AppError
  if (err instanceof AppError) {
    const errorResponse: ApiError = {
      code: err.code,
      message: err.message,
      details: err.details,
      requestId,
      timestamp: new Date().toISOString()
    };

    res.status(err.statusCode).json({ error: errorResponse });
    return;
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    const errorResponse: ApiError = {
      code: 'VALIDATION_ERROR',
      message: err.message,
      requestId,
      timestamp: new Date().toISOString()
    };

    res.status(400).json({ error: errorResponse });
    return;
  }

  // Handle database errors
  if (err.name === 'DatabaseError' || err.message.includes('database')) {
    const errorResponse: ApiError = {
      code: 'DATABASE_ERROR',
      message: 'A database error occurred',
      requestId,
      timestamp: new Date().toISOString()
    };

    res.status(500).json({ error: errorResponse });
    return;
  }

  // Default error response
  const errorResponse: ApiError = {
    code: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production' 
      ? 'An internal error occurred' 
      : err.message,
    requestId,
    timestamp: new Date().toISOString()
  };

  res.status(500).json({ error: errorResponse });
}
