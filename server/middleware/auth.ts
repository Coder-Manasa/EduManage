import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getPrisma, isPostgresConfigured } from '../lib/prisma.ts';
import type { UserRole } from '@prisma/client';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'manasakm549@gmail.com';

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: {
    id: string;
    uid: string;
    email: string;
    displayName: string;
    role: UserRole;
  };
}

export async function requirePostgres(_req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!isPostgresConfigured()) {
    res.status(503).json({
      error: 'PostgreSQL DATABASE_URL is not configured on the server.',
      code: 'POSTGRES_NOT_CONFIGURED',
    });
    return;
  }
  next();
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing bearer token' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty bearer token' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Forbidden: Verified email is required' });
      return;
    }
    req.firebaseUser = decoded;

    const prisma = getPrisma();
    const email = (decoded.email ?? '').trim().toLowerCase();
    const isBootAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const displayName = (decoded.name || email.split('@')[0] || 'EduManage User').slice(0, 120);

    const existing = await prisma.user.findUnique({ where: { uid: decoded.uid } });
    const dbUser = existing
      ? isBootAdmin && existing.role !== 'admin'
        ? await prisma.user.update({
            where: { uid: decoded.uid },
            data: { role: 'admin' },
          })
        : existing
      : await prisma.user.create({
          data: {
            uid: decoded.uid,
            email,
            displayName,
            role: isBootAdmin ? 'admin' : 'student',
          },
        });

    req.dbUser = {
      id: dbUser.id,
      uid: dbUser.uid,
      email: dbUser.email,
      displayName: dbUser.displayName,
      role: dbUser.role,
    };
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser || !roles.includes(req.dbUser.role)) {
      res.status(403).json({ error: 'Forbidden: Insufficient role permissions' });
      return;
    }
    next();
  };
}
