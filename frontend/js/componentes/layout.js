/**
 * Gestor global de sesión en frontend: sincroniza token/usuario con auth/me.php y menú móvil.
 */
const Layout = {
  usuarioActual: null,
  _promesaListo: null,
  _resolverListo: null,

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
          localStorage.setItem(storageKey, JSON.stringify(this.usuarioActual));
        }
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          this.usuarioActual = null;
          window.API?.eliminarToken();
          localStorage.removeItem(storageKey);
        }
      }
    } else {
      this.usuarioActual = null;
      localStorage.removeItem(storageKey);
    }

    if (window.MenuComponente) {
      window.MenuComponente.renderizar('menu-navegacion', this.usuarioActual);
    }

    this.configurarMenuMovil();

    if (this._resolverListo) {
      this._resolverListo(this.usuarioActual);
      this._resolverListo = null;
    }
  },

  configurarMenuMovil() {
    const btnToggle = document.getElementById('btn-menu-toggle');
    const navLinks = document.getElementById('menu-navegacion');

    if (btnToggle && navLinks) {
      btnToggle.addEventListener('click', () => {
        const abierto = navLinks.classList.toggle('open');
        btnToggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      });
    }
  },

  obtenerUsuario() {
    return this.usuarioActual;
  },

  requerirRol(rolesPermitidos, redireccion = 'login.html') {
    const roles = Array.isArray(rolesPermitidos) ? rolesPermitidos : [rolesPermitidos];
    if (!this.usuarioActual || !roles.includes(this.usuarioActual.rol)) {
      const esSubpagina = window.location.pathname.includes('/paginas/');
      const rutaLogin = esSubpagina ? redireccion : `paginas/${redireccion}`;
      window.location.href = rutaLogin;
      return false;
    }
    return true;
  },
};

window.Layout = Layout;

document.addEventListener('DOMContentLoaded', () => {
  Layout.inicializar();
});
