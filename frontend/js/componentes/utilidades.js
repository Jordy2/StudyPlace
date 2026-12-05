/**
 * Utilidades compartidas de UI, sanitización HTML/URL, alertas, pestañas y modales accesibles.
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

  capitalizar(texto) {
    if (!texto) return '';
    const str = String(texto);
    return str.charAt(0).toUpperCase() + str.slice(1);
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

  configurarTabs(raiz = document) {
    const botones = Array.from(raiz.querySelectorAll('.tab-btn'));
    if (!botones.length) return;

    const activar = (btnObjetivo) => {
      const targetId = btnObjetivo.getAttribute('data-target');

      botones.forEach((b) => {
        const activo = b === btnObjetivo;
        b.classList.toggle('active', activo);
        b.setAttribute('aria-selected', activo ? 'true' : 'false');
        b.setAttribute('tabindex', activo ? '0' : '-1');
      });

      raiz.querySelectorAll('.tab-content').forEach((panel) => {
        const activo = panel.id === targetId;
        panel.classList.toggle('active', activo);
        panel.hidden = !activo;
      });
    };

    botones.forEach((btn, indice) => {
      btn.addEventListener('click', () => activar(btn));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const siguiente = botones[(indice + delta + botones.length) % botones.length];
        siguiente.focus();
        activar(siguiente);
      });
    });
  },

  Modal: {
    focoPrevio: new Map(),
    listenerEscapeActivo: false,

    registrarGlobal() {
      if (this.listenerEscapeActivo) return;
      this.listenerEscapeActivo = true;

      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const modalesAbiertos = document.querySelectorAll('.modal-overlay.active');
        const ultimo = modalesAbiertos[modalesAbiertos.length - 1];
        if (ultimo?.id) {
          this.cerrar(ultimo.id);
        }
      });

      document.addEventListener('click', (e) => {
        if (e.target.classList?.contains('modal-overlay') && e.target.classList.contains('active') && e.target.id) {
          this.cerrar(e.target.id);
        }
      });
    },

    abrir(modalId, focoInicialId = null) {
      this.registrarGlobal();
      const modal = document.getElementById(modalId);
      if (!modal) return;

      if (document.activeElement instanceof HTMLElement) {
        this.focoPrevio.set(modalId, document.activeElement);
      }

      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');

      const destino = focoInicialId
        ? document.getElementById(focoInicialId)
        : modal.querySelector('input:not([type="hidden"]), select, textarea, button');
      if (destino instanceof HTMLElement) {
        destino.focus();
      }
    },

    cerrar(modalId, restaurarFoco = true) {
      const modal = document.getElementById(modalId);
      if (!modal) return;

      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');

      const previo = this.focoPrevio.get(modalId);
      this.focoPrevio.delete(modalId);
      if (restaurarFoco && previo instanceof HTMLElement && previo.isConnected) {
        previo.focus();
      }
    },
  },
};

window.Utilidades = Utilidades;
