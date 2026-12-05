/**
 * Componente de barra de navegación dinámica adaptada al rol del usuario autenticado (RNF4).
 */
const MenuComponente = {
  _eventosGlobalesRegistrados: false,

  obtenerRutas() {
    if (window.Layout?.obtenerRutas) {
      return window.Layout.obtenerRutas();
    }

    const esSubpagina = window.location.pathname.includes('/paginas/');
    const prefijoPaginas = esSubpagina ? './' : 'paginas/';
    const prefijoRaiz = esSubpagina ? '../' : './';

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

  obtenerElementosPorRol(usuario, rutas) {
    if (!usuario) {
      return [
        { texto: 'Inicio', url: rutas.inicio, esInicio: true },
        { texto: 'Iniciar Sesión', url: rutas.login, clase: 'btn btn-secondary' },
        { texto: 'Registrarse', url: rutas.registro, clase: 'btn btn-primary' },
      ];
    }

    const items = [{ texto: 'Inicio', url: rutas.inicio, esInicio: true }];

    switch (usuario.rol) {
      case 'estudiante':
        items.push(
          { texto: 'Buscar Mentores', url: rutas.buscar },
          { texto: 'Mis Reservas', url: rutas.reservas }
        );
        break;

      case 'mentor':
        items.push(
          { texto: 'Mi Disponibilidad', url: rutas.disponibilidad },
          { texto: 'Mis Reservas', url: rutas.reservas }
        );
        break;

      case 'administrador':
        items.push(
          { texto: 'Catálogos', url: rutas.catalogos },
          { texto: 'Usuarios', url: rutas.usuarios },
          { texto: 'Auditoría', url: rutas.auditoria }
        );
        break;
    }

    return items;
  },

  obtenerIniciales(nombre) {
    if (window.Utilidades?.obtenerIniciales) {
      return window.Utilidades.obtenerIniciales(nombre);
    }
    if (!nombre) return 'U';
    return String(nombre)
      .trim()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'U';
  },

  esRutaActiva(url, rutaActual) {
    const rutaLimpia = url.replace('./', '').replace('../', '');
    return rutaActual.endsWith(rutaLimpia) ||
      (url.includes('index.html') && (rutaActual.endsWith('/') || rutaActual.endsWith('index.html')));
  },

  renderizar(contenedorId = 'menu-navegacion', usuario = null) {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) return;

    const rutas = this.obtenerRutas();
    const items = this.obtenerElementosPorRol(usuario, rutas);
    const rutaActual = window.location.pathname;

    contenedor.innerHTML = '';

    items.forEach((item) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = item.url;
      a.textContent = item.texto;

      const esActivo = this.esRutaActiva(item.url, rutaActual);

      if (item.clase) {
        a.className = item.clase;
        if (esActivo) a.setAttribute('aria-current', 'page');
      } else {
        a.className = 'nav-link';
        if (esActivo) {
          a.classList.add('active');
          a.setAttribute('aria-current', 'page');
        }
      }

      li.appendChild(a);
      contenedor.appendChild(li);
    });

    if (usuario) {
      const escapar = (v) => this.escaparHtml(v);
      const iniciales = this.obtenerIniciales(usuario.nombre);
      const primerNombre = (usuario.nombre || 'Usuario').trim().split(' ')[0];
      const esPerfilActivo = rutaActual.endsWith('perfil.html');
      const esLogrosActivo = rutaActual.endsWith('logros.html');

      const liProfile = document.createElement('li');
      liProfile.className = 'nav-item-profile dropdown-container';
      liProfile.innerHTML = `
        <button type="button" class="nav-avatar-btn ${esPerfilActivo || esLogrosActivo ? 'active' : ''}" id="btn-user-dropdown" aria-controls="user-dropdown-menu" aria-expanded="false" title="Mi Cuenta: ${escapar(usuario.nombre)} (${escapar(usuario.rol)})" aria-label="Menú de cuenta: perfil y logros">
          <span class="nav-avatar">${escapar(iniciales)}</span>
        </button>
        <div class="user-dropdown-menu" id="user-dropdown-menu" aria-label="Opciones de cuenta">
          <div class="user-dropdown-header">
            <span class="dropdown-user-name">${escapar(primerNombre)}</span>
            <span class="badge badge-rol">${escapar(usuario.rol)}</span>
          </div>
          <div class="dropdown-divider"></div>
          <a href="${rutas.perfil}" class="dropdown-item ${esPerfilActivo ? 'active' : ''}" ${esPerfilActivo ? 'aria-current="page"' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>Mi Perfil</span>
          </a>
          <a href="${rutas.logros}" class="dropdown-item ${esLogrosActivo ? 'active' : ''}" ${esLogrosActivo ? 'aria-current="page"' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="7"></circle>
              <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>
            </svg>
            <span>Mis Logros</span>
          </a>
        </div>
      `;
      contenedor.appendChild(liProfile);

      const liDivider = document.createElement('li');
      liDivider.className = 'nav-item-divider';
      liDivider.innerHTML = '<div class="nav-divider"></div>';
      contenedor.appendChild(liDivider);

      const liLogout = document.createElement('li');
      liLogout.className = 'nav-item-logout';
      const btnLogout = document.createElement('button');
      btnLogout.type = 'button';
      btnLogout.className = 'btn btn-secondary nav-btn-logout';
      btnLogout.textContent = 'Salir';
      btnLogout.addEventListener('click', () => {
        if (window.Layout?.cerrarSesion) {
          window.Layout.cerrarSesion(true);
        } else {
          window.API?.limpiarSesionLocal();
          window.location.href = rutas.login;
        }
      });
      liLogout.appendChild(btnLogout);
      contenedor.appendChild(liLogout);

      this.configurarDropdown();
    }
  },

  cerrarDropdown(devolverFoco = false) {
    const btn = document.getElementById('btn-user-dropdown');
    const menu = document.getElementById('user-dropdown-menu');
    if (!btn || !menu || !menu.classList.contains('open')) return false;

    menu.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    if (devolverFoco) btn.focus();
    return true;
  },

  configurarDropdown() {
    const btn = document.getElementById('btn-user-dropdown');
    const menu = document.getElementById('user-dropdown-menu');
    if (!btn || !menu) return;

    if (btn.dataset.dropdownInit !== '1') {
      btn.dataset.dropdownInit = '1';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const estaAbierto = menu.classList.toggle('open');
        btn.setAttribute('aria-expanded', estaAbierto ? 'true' : 'false');
      });
    }

    if (this._eventosGlobalesRegistrados) return;
    this._eventosGlobalesRegistrados = true;

    document.addEventListener('click', (e) => {
      const btnActual = document.getElementById('btn-user-dropdown');
      const menuActual = document.getElementById('user-dropdown-menu');
      if (!btnActual || !menuActual) return;

      if (!btnActual.contains(e.target) && !menuActual.contains(e.target)) {
        this.cerrarDropdown(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.cerrarDropdown(true)) {
        e.preventDefault();
      }
    });
  },

  escaparHtml(texto) {
    return window.Utilidades
      ? window.Utilidades.escaparHtml(texto)
      : String(texto ?? '');
  },
};

window.MenuComponente = MenuComponente;
