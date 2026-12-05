/** Vista de formularios de login y registro con feedback accesible en tiempo real. */
const AuthVista = {
  mostrarAlerta(mensaje, tipo = 'error') {
    window.Utilidades.mostrarAlerta('alerta', mensaje, tipo === 'error', { duracionMs: 0 });
  },

  limpiarAlerta() {
    window.Utilidades.limpiarAlerta('alerta');
  },

  setBotonCargando(boton, cargando, textoOriginal) {
    if (!boton) return;
    boton.disabled = cargando;
    boton.textContent = cargando ? 'Procesando...' : textoOriginal;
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
      feedback.textContent = mensaje || '';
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
      grupoSemestre.style.display = mostrar ? 'flex' : 'none';
    }
    if (!mostrar) {
      this.limpiarFeedback('semestre');
    }
  },
};

window.AuthVista = AuthVista;
