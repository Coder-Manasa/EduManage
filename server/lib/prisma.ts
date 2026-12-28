import { PrismaClient } from '@prisma/client';

declare global {
  var _eduManagePrisma: PrismaClient | undefined;
}

export function isPostgresConfigured(): boolean {
  const url = process.env['DATABASE_URL'];
  return Boolean(url && url.trim().length > 0 && /^postgres(ql)?:\/\//i.test(url.trim()));
}

export function getPrisma(): PrismaClient {
  if (!isPostgresConfigured()) {
    throw new Error('DATABASE_URL is not configured for PostgreSQL.');
  }
  if (!global._eduManagePrisma) {
    global._eduManagePrisma = new PrismaClient();
  }
  return global._eduManagePrisma;
}
