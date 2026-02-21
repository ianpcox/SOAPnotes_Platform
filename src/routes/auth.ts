import { Router, Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getDatabase } from '../database/connection';
import { AppError } from '../middleware/error-handler';
import { JWTPayload, UserRole } from '../types';

export const authRouter = Router();

// Login
authRouter.post(
  '/login',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
      }

      const db = getDatabase();
      const result = await db.query(
        'SELECT id, email, role, password_hash FROM users WHERE email = $1 AND active = true',
        [email]
      );

      if (result.rows.length === 0) {
        throw new AppError('Invalid credentials', 401, 'UNAUTHORIZED');
      }

      const user = result.rows[0];

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        throw new AppError('Invalid credentials', 401, 'UNAUTHORIZED');
      }

      // Generate JWT token
      const secret = process.env.JWT_SECRET;
      if (!secret) {
        throw new Error('JWT_SECRET not configured');
      }

      const permissions = getPermissionsForRole(user.role);

      const payload: JWTPayload = {
        sub: user.id,
        email: user.email,
        role: user.role as UserRole,
        permissions,
        exp: Math.floor(Date.now() / 1000) + (8 * 60 * 60), // 8 hours
        iat: Math.floor(Date.now() / 1000)
      };

      const token = jwt.sign(payload, secret);

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get current user
authRouter.get(
  '/me',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // This would use the authenticate middleware in real implementation
      // For now, return user from token
      res.json({ message: 'Use /login to get token, then use authenticate middleware' });
    } catch (error) {
      next(error);
    }
  }
);

function getPermissionsForRole(role: string): string[] {
  const rolePermissions: Record<string, string[]> = {
    medical_provider: [
      'soap_notes:create',
      'soap_notes:read',
      'soap_notes:update',
      'soap_notes:delete',
      'soap_notes:share',
      'tasks:create',
      'tasks:read'
    ],
    wellness_advisor: [
      'soap_notes:read',
      'soap_notes:comment',
      'tasks:read',
      'tasks:update'
    ],
    patient: [
      'soap_notes:read'
    ]
  };

  return rolePermissions[role] || [];
}
