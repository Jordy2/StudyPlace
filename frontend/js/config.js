/**
 * Configuración global del cliente HTTP y claves de almacenamiento local para sesión.
 * En producción (GitHub Pages), ajusta URL_API_PRODUCCION según la ruta donde alojes el backend.
 */
const URL_API_PRODUCCION = 'https://studyplace.zkreations.com/api';

const esLocal = typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const obtenerApiUrlMeta = () => {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="studyplace-api-url"]');
  return meta?.getAttribute('content')?.trim() || '';
};

const resolverBaseUrl = () => {
  if (esLocal) {
    return 'http://localhost/StudyPlace/backend/api';
  }
  const urlConfigurada =
    (typeof window !== 'undefined' && window.STUDYPLACE_API_URL) ||
    obtenerApiUrlMeta() ||
    URL_API_PRODUCCION;

  return urlConfigurada.replace(/\/+$/, '');
};

const API_CONFIG = Object.freeze({
  BASE_URL: resolverBaseUrl(),
  TOKEN_KEY: 'studyplace_token',
  USER_KEY: 'studyplace_user',
});

if (typeof window !== 'undefined') {
  window.API_CONFIG = API_CONFIG;
}
