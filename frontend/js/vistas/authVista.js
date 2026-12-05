/** Vista de formularios de login y registro con feedback accesible en tiempo real. */
const AuthVista = {
  esLogin() {
    return Boolean(document.getElementById('form-login'));
  },

  esRegistro() {
    return Boolean(document.getElementById('form-registro'));
  },

  configurarEventosLogin({ onSubmit } = {}) {
    window.Utilidades.inicializarTogglePasswords();
    document.getElementById('form-login')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onSubmit?.();
    });
  },

  configurarEventosRegistro({
    onSubmit,
    onBlurNombre,
    onInputCorreo,
    onInputSemestre,
    onInputPasswords,
    onChangeRol,
  } = {}) {
    window.Utilidades.inicializarTogglePasswords();

    document.getElementById('nombre')?.addEventListener('blur', (e) => onBlurNombre?.(e.target.value));
    document.getElementById('correo')?.addEventListener('input', (e) => onInputCorreo?.(e.target.value));
    document.getElementById('semestre')?.addEventListener('input', (e) => onInputSemestre?.(e.target.value));
    document.getElementById('password')?.addEventListener('input', () => onInputPasswords?.());
    document.getElementById('password_confirm')?.addEventListener('input', () => onInputPasswords?.());
    document.getElementById('rol')?.addEventListener('change', (e) => onChangeRol?.(e.target.value));

    document.getElementById('form-registro')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onSubmit?.();
    });
  },

  obtenerDatosLogin() {
    return {
      correo: document.getElementById('correo')?.value.trim() || '',
      password: document.getElementById('password')?.value || '',
    };
  },

  obtenerDatosRegistro() {
    return {
      nombre: document.getElementById('nombre')?.value.trim() || '',
      correo: document.getElementById('correo')?.value.trim() || '',
      rol: document.getElementById('rol')?.value || 'estudiante',
      semestre: document.getElementById('semestre')?.value || '',
      password: document.getElementById('password')?.value || '',
      passwordConfirm: document.getElementById('password_confirm')?.value || '',
    };
  },

  enfocarCampo(campoId) {
    document.getElementById(campoId)?.focus();
  },

  mostrarAlerta(mensaje, tipo = 'error') {
    window.Utilidades.mostrarAlerta('alerta', mensaje, tipo === 'error', { duracionMs: 0 });
  },

  limpiarAlerta() {
    window.Utilidades.limpiarAlerta('alerta');
  },

  setBotonCargando(cargando, textoOriginal) {
    window.Utilidades.setBotonCargando('btn-submit', cargando, textoOriginal, 'Procesando...');
  },

  setFeedback(campoId, mensaje, tipo = 'error') {
    const input = document.getElementById(campoId);
    const feedback = document.getElementById(`feedback-${campoId}`);

    if (input) {
      input.classList.remove('form-error', 'form-success');
      if (tipo === 'error') {
        input.classList.add('form-error');
        input.setAttribute('aria-invalid', 'true');
      } else if (tipo === 'success') {
        input.classList.add('form-success');
        input.setAttribute('aria-invalid', 'false');
      }
    }

    if (feedback) {
      feedback.innerHTML = '';
      if (mensaje && tipo === 'success') {
        feedback.insertAdjacentHTML(
          'beforeend',
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>'
        );
      }
      if (mensaje) {
        const textoEl = document.createElement('span');
        textoEl.textContent = mensaje;
        feedback.appendChild(textoEl);
      }
      feedback.className = `form-feedback ${tipo}`;
    }
  },

  limpiarFeedback(campoId) {
    const input = document.getElementById(campoId);
    const feedback = document.getElementById(`feedback-${campoId}`);
    if (input) {
      input.classList.remove('form-error', 'form-success');
      input.removeAttribute('aria-invalid');
    }
    if (feedback) {
      feedback.textContent = '';
      feedback.className = 'form-feedback';
    }
  },

  toggleSemestre(mostrar) {
    const grupoSemestre = document.getElementById('grupo-semestre');
    if (grupoSemestre) {
      grupoSemestre.hidden = !mostrar;
    }
    if (!mostrar) {
      this.limpiarFeedback('semestre');
    }
  },
};

window.AuthVista = AuthVista;
