import axios, { AxiosError } from 'axios';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
/** Raíz del servidor (para los archivos de /uploads). */
export const SERVER_URL = API_URL.replace(/\/api\/?$/, '');

export const TOKEN_KEY = 'unihelp.token';

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Se llama cuando el servidor responde 401 (token vencido o usuario desactivado). */
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const isLogin = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isLogin) onUnauthorized();
    return Promise.reject(error);
  },
);

/** Convierte un error del API en un mensaje legible. */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'No hay conexión con el servidor. Revisa que el backend esté encendido.';
    }
    const msg = (error.response.data as { message?: string | string[] })?.message;
    if (Array.isArray(msg)) return msg.join('. ');
    if (msg) return msg;
    if (error.response.status === 403) return 'No tienes permiso para esta acción.';
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}
