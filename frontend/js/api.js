const TIMEOUT_POR_DEFECTO_MS = 8000;
const REINTENTOS_LECTURA = 2;
const RETRASO_BASE_MS = 300;
const ESTADOS_REINTENTABLES = new Set([502, 503, 504]);

/**
 * Cliente HTTP centralizado para comunicarse con la API REST de StudyPlace.
 * Incluye timeout por petición, reintentos con retroceso exponencial en lecturas
 * y manejo controlado de errores de red o disponibilidad.
 */
const API = {
  getTokenKey() {
    return window.API_CONFIG?.TOKEN_KEY || 'studyplace_token';
  },

  getUserKey() {
    return window.API_CONFIG?.USER_KEY || 'studyplace_user';
  },

  obtenerToken() {
    return localStorage.getItem(this.getTokenKey());
  },

  guardarToken(token) {
    localStorage.setItem(this.getTokenKey(), token);
  },

  eliminarToken() {
    localStorage.removeItem(this.getTokenKey());
  },

  limpiarSesionLocal() {
    this.eliminarToken();
    localStorage.removeItem(this.getUserKey());
  },

  esperar(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  async ejecutarConTimeout(url, fetchOptions, timeoutMs) {
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

    try {
      return await fetch(url, {
        ...fetchOptions,
        signal: controlador.signal,
      });
    } finally {
      clearTimeout(temporizador);
    }
  },

  async fetch(endpoint, options = {}) {
    const baseUrl = window.API_CONFIG?.BASE_URL || '';
    const route = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const token = this.obtenerToken();

    const isFormData = options.body instanceof FormData;
    const hasBody = options.body !== undefined && options.body !== null;
    const metodo = (options.method || 'GET').toUpperCase();
    const timeoutMs = options.timeoutMs ?? TIMEOUT_POR_DEFECTO_MS;

    // Solo las operaciones idempotentes (GET/HEAD) se reintentan automáticamente para evitar duplicar escrituras.
    const maxReintentos = options.reintentos ?? (metodo === 'GET' || metodo === 'HEAD' ? REINTENTOS_LECTURA : 0);

    const headers = {
      Accept: 'application/json',
      ...(!isFormData && hasBody && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    const body = hasBody && !isFormData && typeof options.body === 'object'
      ? JSON.stringify(options.body)
      : options.body;

    const { timeoutMs: _timeout, reintentos: _reintentos, ...fetchOptions } = options;

    for (let intento = 0; intento <= maxReintentos; intento++) {
      try {
        const response = await this.ejecutarConTimeout(
          `${baseUrl}${route}`,
          { ...fetchOptions, method: metodo, headers, body },
          timeoutMs
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          if (ESTADOS_REINTENTABLES.has(response.status) && intento < maxReintentos) {
            await this.esperar(RETRASO_BASE_MS * (2 ** intento));
            continue;
          }

          if (response.status === 401) {
            const habiaToken = Boolean(token);
            this.limpiarSesionLocal();
            const esAuthPublico = route.startsWith('/auth/login') || route.startsWith('/auth/registro') || route.startsWith('/auth/me');
            if (habiaToken && !esAuthPublico && typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('studyplace:sesion-expirada', {
                detail: { endpoint: route },
              }));
            }
          }

          const error = new Error(
            data?.error || data?.mensaje || `Error HTTP ${response.status}`
          );
          error.status = response.status;
          error.detalles = data;
          throw error;
        }

        if (data === null) {
          const errorFormato = new Error('Respuesta inválida del servidor.');
          errorFormato.status = response.status;
          throw errorFormato;
        }

        return data;
      } catch (err) {
        // Los errores HTTP ya procesados (400, 401, 403, 404, 422, 500, o 502-504 agotados) se propagan directo.
        if (err.status !== undefined) {
          throw err;
        }

        const esTimeout = err.name === 'AbortError';
        if (intento < maxReintentos) {
          await this.esperar(RETRASO_BASE_MS * (2 ** intento));
          continue;
        }

        const mensaje = esTimeout
          ? 'La solicitud tardó demasiado. Verifica tu conexión e intenta nuevamente.'
          : 'No se pudo conectar con el servidor. Intenta nuevamente en unos momentos.';
        const errorRed = new Error(mensaje);
        errorRed.status = esTimeout ? 408 : 0;
        errorRed.esTimeout = esTimeout;
        errorRed.esRed = !esTimeout;
        throw errorRed;
      }
    }
  },
};

window.API = API;
