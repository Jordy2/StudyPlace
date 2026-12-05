/**
 * Configuración global del cliente HTTP y claves de almacenamiento local para sesión.
 */
const esLocal = typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const API_CONFIG = {
  BASE_URL: esLocal
    ? 'http://localhost/StudyPlace/backend/api'
    : (typeof window !== 'undefined' && window.STUDYPLACE_API_URL) || 'http://localhost/StudyPlace/backend/api',
  TOKEN_KEY: 'studyplace_token',
  USER_KEY: 'studyplace_user',
};

if (typeof window !== 'undefined') {
  window.API_CONFIG = API_CONFIG;
}
