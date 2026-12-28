import { PrismaClient } from '@prisma/client';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

declare global {
  var _eduManagePrisma: PrismaClient | undefined;
}

export type SchemaStatus = 'not_configured' | 'checking' | 'ready' | 'error';

let schemaStatus: SchemaStatus = 'not_configured';
let schemaErrorCode: string | null = null;
let schemaInitPromise: Promise<SchemaStatus> | null = null;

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

export function getSchemaStatus(): SchemaStatus {
  if (!isPostgresConfigured()) return 'not_configured';
  return schemaStatus;
}

export function getSchemaErrorCode(): string | null {
  if (!isPostgresConfigured()) return null;
  return schemaErrorCode;
}

function classifyDbError(err: unknown): string {
  const url = (process.env['DATABASE_URL'] || '').trim();
  const isLocalhost = /^postgres(?:ql)?:\/\/[^/]*@(?:localhost|127\.0\.0\.1)(?:[:/]|$)/i.test(url);
  const raw = err instanceof Error ? err.message : String(err);
  if (isLocalhost) return 'LOCALHOST_NOT_REACHABLE_FROM_CLOUD';
  if (/authentication failed|password authentication|28P01|P1000/i.test(raw)) return 'AUTH_FAILED';
  if (/ENOTFOUND|getaddrinfo|could not translate host/i.test(raw)) return 'HOST_NOT_FOUND';
  if (/ECONNREFUSED|P1001/i.test(raw)) return 'CONNECTION_REFUSED';
  if (/timeout|timed out|P1002|P1008/i.test(raw)) return 'CONNECTION_TIMEOUT';
  if (/SSL|TLS|certificate/i.test(raw)) return 'SSL_ERROR';
  if (/P1012|P1013|invalid.*url|database string/i.test(raw)) return 'INVALID_URL_FORMAT';
  if (/permission denied|42501/i.test(raw)) return 'PERMISSION_DENIED';
  return 'SCHEMA_PUSH_ERROR';
}

function sanitizeDbError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  return raw.replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, 'postgresql://***').slice(0, 400);
}

export async function ensurePostgresSchema(): Promise<SchemaStatus> {
  if (!isPostgresConfigured()) {
    schemaStatus = 'not_configured';
    schemaErrorCode = null;
    return schemaStatus;
  }
  if (schemaStatus === 'ready') return schemaStatus;
  if (schemaInitPromise) return schemaInitPromise;

  schemaStatus = 'checking';
  schemaErrorCode = null;
  schemaInitPromise = (async () => {
    try {
      const prisma = getPrisma();
      const rows = await prisma.$queryRaw<{ exists: boolean }[]>`
        SELECT to_regclass('public.users') IS NOT NULL AS "exists"
      `;
      if (rows[0]?.exists) {
        schemaStatus = 'ready';
        console.log('PostgreSQL schema verified: tables already exist.');
        return schemaStatus;
      }

      const prismaBin = path.resolve(__dirname, '../../node_modules/prisma/build/index.js');
      if (!fs.existsSync(prismaBin)) {
        throw new Error('Prisma CLI binary not found in node_modules.');
      }

      console.log('PostgreSQL users table missing — running prisma db push...');
      await execFileAsync(process.execPath, [prismaBin, 'db', 'push', '--skip-generate'], {
        env: process.env,
        timeout: 60_000,
        cwd: path.resolve(__dirname, '../..'),
      });

      const verifyRows = await prisma.$queryRaw<{ exists: boolean }[]>`
        SELECT to_regclass('public.users') IS NOT NULL AS "exists"
      `;
      if (verifyRows[0]?.exists) {
        schemaStatus = 'ready';
        console.log('PostgreSQL schema initialized successfully.');
      } else {
        schemaStatus = 'error';
        schemaErrorCode = 'TABLE_NOT_FOUND_AFTER_PUSH';
        console.error('PostgreSQL schema push finished, but public.users was not found.');
      }
      return schemaStatus;
    } catch (err) {
      schemaStatus = 'error';
      schemaErrorCode = classifyDbError(err);
      console.error('PostgreSQL schema initialization failed:', schemaErrorCode, sanitizeDbError(err));
      return schemaStatus;
    } finally {
      schemaInitPromise = null;
    }
  })();

  return schemaInitPromise;
}
