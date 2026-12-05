/**
 * Gestor global de sesión en frontend: rutas, sincronización con auth/me.php,
 * cierre por expiración (401) y menú móvil accesible.
 */
const Layout = {
  usuarioActual: null,
  sesionConfirmada: false,
  _promesaListo: null,
  _resolverListo: null,
  _eventosMovilRegistrados: false,
  _eventoExpiracionRegistrado: false,

  esSubpagina() {
    return window.location.pathname.includes('/paginas/');
  },

  obtenerRutas() {
    const sub = this.esSubpagina();
    const prefijoPaginas = sub ? './' : 'paginas/';
    const prefijoRaiz = sub ? '../' : './';

    return {
      inicio: `${prefijoRaiz}index.html`,
      login: `${prefijoPaginas}login.html`,
      registro: `${prefijoPaginas}registro.html`,
      catalogos: `${prefijoPaginas}catalogos.html`,
      perfil: `${prefijoPaginas}perfil.html`,
      buscar: `${prefijoPaginas}buscar.html`,
      reservas: `${prefijoPaginas}reservas.html`,
      logros: `${prefijoPaginas}logros.html`,
      disponibilidad: `${prefijoPaginas}disponibilidad.html`,
      usuarios: `${prefijoPaginas}usuarios.html`,
      auditoria: `${prefijoPaginas}auditoria.html`,
    };
  },

  esperarInicializacion() {
    if (!this._promesaListo) {
      this._promesaListo = new Promise((resolve) => {
        this._resolverListo = resolve;
      });
    }
    return this._promesaListo;
  },

  /**
   * Inicializa la sesión y revalida contra auth/me.php; conserva caché ante fallos temporales de red/503.
   */
  async inicializar() {
    this.esperarInicializacion();
    this.registrarExpiracionGlobal();

    const token = window.API?.obtenerToken();
    const storageKey = window.API_CONFIG?.USER_KEY || 'studyplace_user';

    if (token) {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        try {
          this.usuarioActual = JSON.parse(stored);
        } catch (_) {
          this.usuarioActual = null;
          localStorage.removeItem(storageKey);
        }
      }

      try {
        const res = await window.API?.fetch('auth/me.php');
        if (res?.datos?.usuario) {
          this.usuarioActual = res.datos.usuario;
          this.sesionConfirmada = true;
          localStorage.setItem(storageKey, JSON.stringify(this.usuarioActual));
        }
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          this.usuarioActual = null;
          this.sesionConfirmada = false;
          window.API?.limpiarSesionLocal();
        }
      }
    } else {
      this.usuarioActual = null;
      this.sesionConfirmada = false;
      localStorage.removeItem(storageKey);
    }

    if (window.MenuComponente) {
      window.MenuComponente.renderizar('menu-navegacion', this.usuarioActual);
    }

    this.actualizarCtaInicio();
    this.configurarMenuMovil();

    if (this._resolverListo) {
      this._resolverListo(this.usuarioActual);
      this._resolverListo = null;
    }
  },

  actualizarUsuario(usuario, token = null) {
    if (token && window.API?.guardarToken) {
      window.API.guardarToken(token);
    }

    const storageKey = window.API_CONFIG?.USER_KEY || 'studyplace_user';
    this.usuarioActual = usuario || null;

    if (this.usuarioActual) {
      localStorage.setItem(storageKey, JSON.stringify(this.usuarioActual));
    } else {
      localStorage.removeItem(storageKey);
    }

    if (window.MenuComponente) {
      window.MenuComponente.renderizar('menu-navegacion', this.usuarioActual);
    }
  },

  async cerrarSesion(llamarApi = false) {
    const rutas = this.obtenerRutas();
    if (llamarApi) {
      try {
        await window.API?.fetch('auth/logout.php', { method: 'POST' });
      } catch (err) {
        console.warn('No se pudo cerrar la sesión en el servidor:', err?.message || err);
      }
    }

    this.usuarioActual = null;
    window.API?.limpiarSesionLocal();
    window.location.href = rutas.login;
  },

  registrarExpiracionGlobal() {
    if (this._eventoExpiracionRegistrado) return;
    this._eventoExpiracionRegistrado = true;

    window.addEventListener('studyplace:sesion-expirada', () => {
      this.usuarioActual = null;
      const ruta = window.location.pathname;
      const esPublica = ruta.endsWith('login.html') ||
        ruta.endsWith('registro.html') ||
        ruta.endsWith('index.html') ||
        ruta.endsWith('/');

      if (!esPublica) {
        window.location.href = this.obtenerRutas().login;
      } else if (window.MenuComponente) {
        window.MenuComponente.renderizar('menu-navegacion', null);
      }
    });
  },

  cerrarMenuMovil(devolverFoco = false) {
    const btnToggle = document.getElementById('btn-menu-toggle');
    const navLinks = document.getElementById('menu-navegacion');
    if (!btnToggle || !navLinks || !navLinks.classList.contains('open')) return;

    navLinks.classList.remove('open');
    btnToggle.setAttribute('aria-expanded', 'false');
    if (devolverFoco) btnToggle.focus();
  },

  configurarMenuMovil() {
    const btnToggle = document.getElementById('btn-menu-toggle');
    const navLinks = document.getElementById('menu-navegacion');
    if (!btnToggle || !navLinks) return;

    if (btnToggle.dataset.menuInit !== '1') {
      btnToggle.dataset.menuInit = '1';
      btnToggle.addEventListener('click', () => {
        const abierto = navLinks.classList.toggle('open');
        btnToggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      });
    }

    if (this._eventosMovilRegistrados) return;
    this._eventosMovilRegistrados = true;

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const nav = document.getElementById('menu-navegacion');
      if (!nav?.classList.contains('open')) return;
      const focoEnMenu = nav.contains(document.activeElement);
      this.cerrarMenuMovil(focoEnMenu);
    });

    document.addEventListener('click', (e) => {
      const header = document.querySelector('header.header');
      if (header && !header.contains(e.target)) {
        this.cerrarMenuMovil(false);
      }
    });

    navLinks.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        this.cerrarMenuMovil(false);
      }
    });

    const mediaDesktop = window.matchMedia('(min-width: 769px)');
    mediaDesktop.addEventListener('change', (e) => {
      if (e.matches) this.cerrarMenuMovil(false);
    });
  },

  obtenerUsuario() {
    return this.usuarioActual;
  },

  desbloquearVista() {
    document.documentElement.classList.remove('auth-pending');
  },

  actualizarCtaInicio() {
    const cta = document.getElementById('hero-cta');
    if (!cta) return;

    const rutas = this.obtenerRutas();
    const rol = this.usuarioActual?.rol;
    if (rol === 'estudiante') {
      cta.href = rutas.buscar;
      cta.textContent = 'Buscar Mentores';
    } else if (rol === 'mentor') {
      cta.href = rutas.disponibilidad;
      cta.textContent = 'Gestionar Mi Disponibilidad';
    } else if (rol === 'administrador') {
      cta.href = rutas.catalogos;
      cta.textContent = 'Administrar Catálogos';
    } else {
      cta.href = rutas.login;
      cta.textContent = 'Comenzar ahora';
    }
  },

  requerirRol(rolesPermitidos, redireccion = 'login.html') {
    const roles = Array.isArray(rolesPermitidos) ? rolesPermitidos : [rolesPermitidos];
    if (!this.usuarioActual || !roles.includes(this.usuarioActual.rol)) {
      const rutaLogin = this.esSubpagina() ? redireccion : `paginas/${redireccion}`;
      window.location.replace(rutaLogin);
      return false;
    }
    this.desbloquearVista();
    return true;
  },

  redirigirSiAutenticado(destino = null) {
    if (!this.usuarioActual || !this.sesionConfirmada) {
      this.desbloquearVista();
      return false;
    }
    const url = destino || this.obtenerRutas().inicio;
    window.location.replace(url);
    return true;
  },
};

window.Layout = Layout;

document.addEventListener('DOMContentLoaded', () => {
  Layout.inicializar();
});
