const LOCAL_API_ORIGIN = 'http://localhost:3000';

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const hostname = typeof window === 'undefined' ? '' : window.location.hostname;
  const isLocalDevelopment = hostname === 'localhost' || hostname === '127.0.0.1';
  return `${isLocalDevelopment ? LOCAL_API_ORIGIN : ''}${normalizedPath}`;
}
