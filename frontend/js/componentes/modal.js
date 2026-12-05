/**
 * Componente accesible para modales: cierre unificado (Escape/backdrop/botones),
 * trampa de foco (Tab/Shift+Tab), atributo inert en fondo y confirmaciones reutilizables.
 */
const SELECTOR_ENFOCABLES = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const ModalComponente = {
  focoPrevio: new Map(),
  callbacksCerrar: new Map(),
  listenerGlobalActivo: false,

  obtenerModalesAbiertos() {
    return Array.from(document.querySelectorAll('.modal-overlay.active'));
  },

  obtenerModalSuperior() {
    const abiertos = this.obtenerModalesAbiertos();
    return abiertos[abiertos.length - 1] || null;
  },

  obtenerEnfocables(modal) {
    return Array.from(modal.querySelectorAll(SELECTOR_ENFOCABLES)).filter(
      (el) => !el.hasAttribute('hidden') && !el.closest('[hidden]') && el.offsetParent !== null
    );
  },

  actualizarInertFondo(hayModalAbierto) {
    document.querySelectorAll('body > header, body > main, body > footer').forEach((el) => {
      if (hayModalAbierto) {
        el.setAttribute('inert', '');
      } else {
        el.removeAttribute('inert');
      }
    });
  },

  registrarGlobal() {
    if (this.listenerGlobalActivo) return;
    this.listenerGlobalActivo = true;

    document.addEventListener('keydown', (e) => {
      const superior = this.obtenerModalSuperior();
      if (!superior) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (superior.id) this.cerrar(superior.id);
        return;
      }

      if (e.key === 'Tab') {
        const enfocables = this.obtenerEnfocables(superior);
        if (!enfocables.length) {
          e.preventDefault();
          return;
        }

        const primero = enfocables[0];
        const ultimo = enfocables[enfocables.length - 1];
        const actual = document.activeElement;

        if (!superior.contains(actual)) {
          e.preventDefault();
          primero.focus();
        } else if (e.shiftKey && actual === primero) {
          e.preventDefault();
          ultimo.focus();
        } else if (!e.shiftKey && actual === ultimo) {
          e.preventDefault();
          primero.focus();
        }
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target.classList?.contains('modal-overlay') && e.target.classList.contains('active') && e.target.id) {
        this.cerrar(e.target.id);
        return;
      }

      const btnCerrar = e.target.closest?.('.modal-close, .btn-modal-cancelar, .btn-cancelar-edicion, [data-modal-close]');
      if (!btnCerrar) return;

      const modal = btnCerrar.closest('.modal-overlay');
      if (modal?.classList.contains('active') && modal.id) {
        this.cerrar(modal.id);
      }
    });
  },

  abrir(modalId, focoInicialId = null, { alCerrar = null } = {}) {
    this.registrarGlobal();
    const modal = document.getElementById(modalId);
    if (!modal) return;

    if (document.activeElement instanceof HTMLElement) {
      this.focoPrevio.set(modalId, document.activeElement);
    }

    if (typeof alCerrar === 'function') {
      this.callbacksCerrar.set(modalId, alCerrar);
    }

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    this.actualizarInertFondo(true);

    const destino = focoInicialId
      ? document.getElementById(focoInicialId)
      : this.obtenerEnfocables(modal)[0];
    if (destino instanceof HTMLElement) {
      destino.focus();
    }
  },

  cerrar(modalId, restaurarFoco = true) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');

    if (this.obtenerModalesAbiertos().length === 0) {
      this.actualizarInertFondo(false);
    }

    const cb = this.callbacksCerrar.get(modalId);
    this.callbacksCerrar.delete(modalId);
    if (typeof cb === 'function') {
      cb();
    }

    const previo = this.focoPrevio.get(modalId);
    this.focoPrevio.delete(modalId);
    if (restaurarFoco && previo instanceof HTMLElement && previo.isConnected) {
      previo.focus();
    }
  },

  /**
   * Abre un modal de confirmación existente o dinámico, ejecutando onConfirmar con bloqueo anti-doble clic.
   */
  confirmar({
    modalId,
    mensajeId,
    btnConfirmarId,
    titulo = 'Confirmar acción',
    mensaje = '',
    textoConfirmar = 'Confirmar',
    textoCargando = 'Procesando...',
    variante = 'danger',
    onConfirmar = null,
    alCancelar = null,
  } = {}) {
    const msgEl = mensajeId ? document.getElementById(mensajeId) : null;
    if (msgEl) msgEl.textContent = mensaje;

    const modal = document.getElementById(modalId);
    const titleEl = modal?.querySelector('.modal-title');
    if (titleEl && titulo) titleEl.textContent = titulo;

    const btn = btnConfirmarId ? document.getElementById(btnConfirmarId) : null;
    if (btn) {
      btn.className = `btn btn-${variante}`;
      btn.textContent = textoConfirmar;
      btn.onclick = async () => {
        if (typeof onConfirmar !== 'function') {
          this.cerrar(modalId);
          return;
        }
        window.Utilidades?.setBotonCargando(btn, true, textoConfirmar, textoCargando);
        try {
          await onConfirmar();
        } finally {
          window.Utilidades?.setBotonCargando(btn, false, textoConfirmar);
        }
      };
    }

    this.abrir(modalId, btnConfirmarId || null, { alCerrar: alCancelar });
  },
};

window.ModalComponente = ModalComponente;
