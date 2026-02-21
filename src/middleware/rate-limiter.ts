import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { logger } from '../utils/logger';

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000'); // 1 hour
const maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000');

export const rateLimiter = rateLimit({
  windowMs,
  max: maxRequests,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      userAgent: req.get('user-agent')
    });
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later',
        timestamp: new Date().toISOString()
      }
    });
  },
  skip: (req: Request) => {
    // Skip rate limiting for health checks
    return req.path === '/health';
  }
});

// Role-based rate limiters
export const providerRateLimiter = rateLimit({
  windowMs,
  max: 1000,
  keyGenerator: (req: Request) => {
    return req.user?.id || req.ip;
  }
});

export const advisorRateLimiter = rateLimit({
  windowMs,
  max: 500,
  keyGenerator: (req: Request) => {
    return req.user?.id || req.ip;
  }
});

export const patientRateLimiter = rateLimit({
  windowMs,
  max: 100,
  keyGenerator: (req: Request) => {
    return req.user?.id || req.ip;
  }
});
