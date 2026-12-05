/**
 * Configuración global del cliente HTTP y claves de almacenamiento local para sesión.
 */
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
  const urlConfigurada = (typeof window !== 'undefined' && window.STUDYPLACE_API_URL) || obtenerApiUrlMeta();
  if (!urlConfigurada && typeof console !== 'undefined') {
    console.warn('StudyPlace: configura window.STUDYPLACE_API_URL o <meta name="studyplace-api-url"> para entornos fuera de localhost.');
  }
  return urlConfigurada || '';
};

const API_CONFIG = Object.freeze({
  BASE_URL: resolverBaseUrl(),
  TOKEN_KEY: 'studyplace_token',
  USER_KEY: 'studyplace_user',
});

if (typeof window !== 'undefined') {
  window.API_CONFIG = API_CONFIG;
}
