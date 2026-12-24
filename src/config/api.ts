// Dirección de la API. Instalada, comparte la de la página (https://servidor/api), así
// que funciona desde cualquier computadora sin configurar nada. Al programar se usa la
// API local. VITE_API_URL la cambia en ambos casos.
const DEFAULT_URL = import.meta.env.DEV ? 'http://localhost:8080' : '/api';

export const API_URL: string = (import.meta.env.VITE_API_URL || DEFAULT_URL).replace(/\/+$/, '');

// Conexiones en vivo: misma dirección, con ws:// o wss:// según sea http o https.
export const WS_URL: string = new URL(API_URL, window.location.origin).href
  .replace(/^http/, 'ws')
  .replace(/\/+$/, '');
