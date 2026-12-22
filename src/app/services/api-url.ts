const LOCAL_API_ORIGIN = 'http://localhost:3000';

/**
 * In production, API paths stay on the frontend origin and are forwarded by
 * Vercel to the Monster API. This keeps the session cookie first-party.
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const hostname = typeof window === 'undefined' ? '' : window.location.hostname;
  const isLocalDevelopment = hostname === 'localhost' || hostname === '127.0.0.1';
  return `${isLocalDevelopment ? LOCAL_API_ORIGIN : ''}${normalizedPath}`;
}
