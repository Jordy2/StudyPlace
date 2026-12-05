/**
 * Utilidades compartidas de UI, sanitización HTML/URL, validadores, alertas, pestañas y selectores.
 */
const Utilidades = {
  escaparHtml(texto) {
    if (texto === null || texto === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(texto);
    return div.innerHTML;
  },

  esUrlWebSegura(url) {
    const limpia = String(url ?? '').trim();
    return /^https?:\/\/\S+$/i.test(limpia) ? limpia : null;
  },

  formatearEnlaceSeguro(url, textoEnlace = 'Abrir enlace') {
    const urlSegura = Utilidades.esUrlWebSegura(url);
    if (!urlSegura) {
      return `<span>${Utilidades.escaparHtml(url)}</span>`;
    }
    const iconoExterno = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>';
    return `<a class="link-external" href="${Utilidades.escaparHtml(urlSegura)}" target="_blank" rel="noopener noreferrer"><span>${Utilidades.escaparHtml(textoEnlace)}</span>${iconoExterno}</a>`;
  },

  capitalizar(texto) {
    if (!texto) return '';
    const str = String(texto);
    return str.charAt(0).toUpperCase() + str.slice(1);
  },

  obtenerIniciales(nombre, fallback = 'U') {
    if (!nombre) return fallback;
    const iniciales = String(nombre)
      .trim()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
    return iniciales || fallback;
  },

  Validadores: {
    esEmailValido(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email ?? '').trim());
    },

    esSemestreValido(valor) {
      const num = Number(valor);
      return Number.isInteger(num) && num >= 1 && num <= 12;
    },

    esPasswordValida(password, minLongitud = 8) {
      return typeof password === 'string' && password.length >= minLongitud;
    },

    esRangoHorarioValido(inicio, fin) {
      return Boolean(inicio && fin && inicio < fin);
    },

    esTextoEnRango(texto, min = 1, max = 255) {
      const limpio = String(texto ?? '').trim();
      return limpio.length >= min && limpio.length <= max;
    },

    esUrlWebSegura(url, maxLongitud = 255) {
      const limpia = String(url ?? '').trim();
      return limpia.length > 0 && limpia.length <= maxLongitud && /^https?:\/\/\S+$/i.test(limpia);
    },
  },

  mostrarAlerta(contenedorId, mensaje, esError = false, opciones = {}) {
    const alerta = document.getElementById(contenedorId);
    if (!alerta) return;

    const { duracionMs = 4500, scrollArriba = false } = opciones;
    alerta.textContent = mensaje;
    alerta.className = `alert visible ${esError ? 'alert-error' : 'alert-success'}`;

    if (scrollArriba) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (alerta.dataset.timerId) {
      clearTimeout(Number(alerta.dataset.timerId));
      delete alerta.dataset.timerId;
    }

    if (duracionMs > 0) {
      const id = setTimeout(() => {
        alerta.className = 'alert';
        alerta.textContent = '';
        delete alerta.dataset.timerId;
      }, duracionMs);
      alerta.dataset.timerId = String(id);
    }
  },

  limpiarAlerta(contenedorId) {
    const alerta = document.getElementById(contenedorId);
    if (!alerta) return;
    if (alerta.dataset.timerId) {
      clearTimeout(Number(alerta.dataset.timerId));
      delete alerta.dataset.timerId;
    }
    alerta.textContent = '';
    alerta.className = 'alert';
  },

  setBotonCargando(botonOrId, cargando, textoReposo, textoCargando = 'Procesando...') {
    const boton = typeof botonOrId === 'string'
      ? document.getElementById(botonOrId)
      : botonOrId;
    if (!boton) return;

    if (cargando) {
      if (!boton.dataset.textoOriginal) {
        boton.dataset.textoOriginal = textoReposo || boton.textContent.trim();
      }
      boton.disabled = true;
      boton.setAttribute('aria-busy', 'true');
      boton.textContent = textoCargando;
    } else {
      boton.disabled = false;
      boton.removeAttribute('aria-busy');
      boton.textContent = textoReposo || boton.dataset.textoOriginal || boton.textContent;
    }
  },

  llenarSelect(selectOrId, items = [], { placeholder = '', mapear = null } = {}) {
    const select = typeof selectOrId === 'string'
      ? document.getElementById(selectOrId)
      : selectOrId;
    if (!select) return;

    select.innerHTML = '';
    if (placeholder) {
      const optVacia = document.createElement('option');
      optVacia.value = '';
      optVacia.textContent = placeholder;
      select.appendChild(optVacia);
    }

    (items || []).forEach((item) => {
      const opt = document.createElement('option');
      const mapeado = typeof mapear === 'function' ? mapear(item) : item;
      opt.value = String(mapeado?.value ?? item?.id ?? '');
      opt.textContent = String(mapeado?.label ?? item?.nombre ?? '');
      select.appendChild(opt);
    });
  },

  inicializarTogglePasswords(raiz = document) {
    raiz.querySelectorAll('.btn-toggle-password').forEach((btn) => {
      if (btn.dataset.toggleInit === '1') return;
      btn.dataset.toggleInit = '1';

      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (!input) return;

        const esPassword = input.type === 'password';
        input.type = esPassword ? 'text' : 'password';

        const eyeOpen = btn.querySelector('.eye-open');
        const eyeClosed = btn.querySelector('.eye-closed');
        if (eyeOpen && eyeClosed) {
          eyeOpen.style.display = esPassword ? 'none' : 'block';
          eyeClosed.style.display = esPassword ? 'block' : 'none';
        }

        const estado = esPassword ? 'Ocultar contraseña' : 'Mostrar contraseña';
        btn.setAttribute('aria-label', estado);
        btn.setAttribute('title', estado);
      });
    });
  },

  activarTab(targetId, raiz = document) {
    const botones = Array.from(raiz.querySelectorAll('.tab-btn'));
    const paneles = Array.from(raiz.querySelectorAll('.tab-content'));
    if (!botones.length || !targetId) return;

    botones.forEach((b) => {
      const activo = b.getAttribute('data-target') === targetId;
      b.classList.toggle('active', activo);
      b.setAttribute('aria-selected', activo ? 'true' : 'false');
      b.setAttribute('tabindex', activo ? '0' : '-1');
    });

    paneles.forEach((panel) => {
      const activo = panel.id === targetId;
      panel.classList.toggle('active', activo);
      panel.hidden = !activo;
    });
  },

  configurarTabs(raiz = document) {
    const botones = Array.from(raiz.querySelectorAll('.tab-btn'));
    if (!botones.length) return;

    botones.forEach((btn, indice) => {
      if (btn.dataset.tabInit === '1') return;
      btn.dataset.tabInit = '1';

      btn.addEventListener('click', () => {
        Utilidades.activarTab(btn.getAttribute('data-target'), raiz);
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const siguiente = botones[(indice + delta + botones.length) % botones.length];
        siguiente.focus();
        Utilidades.activarTab(siguiente.getAttribute('data-target'), raiz);
      });
    });
  },

  // Alias temporal mientras los módulos migran a ModalComponente (Plan 03).
  Modal: {
    abrir(modalId, focoInicialId = null, opciones = {}) {
      window.ModalComponente?.abrir(modalId, focoInicialId, opciones);
    },

    cerrar(modalId, restaurarFoco = true) {
      window.ModalComponente?.cerrar(modalId, restaurarFoco);
    },
  },
};

window.Utilidades = Utilidades;
