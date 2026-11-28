const isLocalhost =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1';

export const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL ||
  (isLocalhost ? 'http://localhost:8080' : window.location.origin);

export const WS_URL = `${BACKEND_URL}/ws`;
