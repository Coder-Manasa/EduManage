import { auth } from './firebase.ts';

let cachedPgStatus: boolean | null = null;
let inflightCheck: Promise<boolean> | null = null;

export async function isPostgresBackendActive(): Promise<boolean> {
  if (cachedPgStatus !== null) return cachedPgStatus;
  if (inflightCheck) return inflightCheck;

  inflightCheck = fetch('/api/health')
    .then(async (res) => {
      if (!res.ok) return false;
      const body = (await res.json()) as { postgresConfigured?: boolean; schemaReady?: boolean };
      return Boolean(body.postgresConfigured && body.schemaReady);
    })
    .catch(() => false)
    .then((active) => {
      cachedPgStatus = active;
      inflightCheck = null;
      return active;
    });

  return inflightCheck;
}

export async function authApiFetch<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(path, { ...init, headers });
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}
