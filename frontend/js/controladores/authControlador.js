/**
 * Controlador de eventos y validación en tiempo real para login.html y registro.html.
 */
document.addEventListener('DOMContentLoaded', () => {
  window.Utilidades.inicializarTogglePasswords();

  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    const btnSubmit = document.getElementById('btn-submit');

    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      window.AuthVista.limpiarAlerta();

      const correo = document.getElementById('correo')?.value.trim();
      const password = document.getElementById('password')?.value;

      if (!correo || !password) {
        window.AuthVista.mostrarAlerta('Por favor completa todos los campos requeridos.', 'error');
        return;
      }

      window.AuthVista.setBotonCargando(btnSubmit, true, 'Iniciar Sesión');

      try {
        const respuesta = await window.AuthModelo.login(correo, password);

        if (respuesta && respuesta.datos?.token) {
          window.API.guardarToken(respuesta.datos.token);

          const userKey = window.API_CONFIG?.USER_KEY || 'studyplace_user';
          if (respuesta.datos.usuario) {
            localStorage.setItem(userKey, JSON.stringify(respuesta.datos.usuario));
          }

          window.AuthVista.mostrarAlerta('Inicio de sesión exitoso. Redirigiendo...', 'success');
          setTimeout(() => {
            window.location.href = '../index.html';
          }, 800);
        } else {
          throw new Error('Respuesta de sesión inválida.');
        }
      } catch (error) {
        window.AuthVista.mostrarAlerta(error.message || 'Error al iniciar sesión.', 'error');
        window.AuthVista.setBotonCargando(btnSubmit, false, 'Iniciar Sesión');
      }
    });
  }

  const formRegistro = document.getElementById('form-registro');
  if (formRegistro) {
    const btnSubmit = document.getElementById('btn-submit');
    const rolSelect = document.getElementById('rol');

    const inputNombre = document.getElementById('nombre');
    const inputCorreo = document.getElementById('correo');
    const inputSemestre = document.getElementById('semestre');
    const inputPassword = document.getElementById('password');
    const inputPasswordConfirm = document.getElementById('password_confirm');

    const validarEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const validarCoincidenciaPasswords = () => {
      const pass = inputPassword?.value || '';
      const passConfirm = inputPasswordConfirm?.value || '';

      if (pass.length === 0) {
        window.AuthVista.limpiarFeedback('password');
      } else if (pass.length < 8) {
        window.AuthVista.setFeedback('password', `La contraseña debe tener al menos 8 caracteres (llevas ${pass.length})`, 'error');
      } else {
        window.AuthVista.setFeedback('password', '✓ Longitud de contraseña correcta', 'success');
      }

      if (passConfirm.length === 0) {
        window.AuthVista.limpiarFeedback('password_confirm');
      } else if (pass !== passConfirm) {
        window.AuthVista.setFeedback('password_confirm', 'Las contraseñas ingresadas no coinciden', 'error');
      } else if (pass.length < 8) {
        window.AuthVista.setFeedback('password_confirm', 'Las contraseñas coinciden pero deben tener al menos 8 caracteres', 'error');
      } else {
        window.AuthVista.setFeedback('password_confirm', '✓ Las contraseñas coinciden', 'success');
      }
    };

    inputNombre?.addEventListener('blur', () => {
      const val = inputNombre.value.trim();
      if (!val) {
        window.AuthVista.setFeedback('nombre', 'El nombre completo es obligatorio', 'error');
      } else {
        window.AuthVista.limpiarFeedback('nombre');
      }
    });

    inputCorreo?.addEventListener('input', () => {
      const val = inputCorreo.value.trim();
      if (!val) {
        window.AuthVista.limpiarFeedback('correo');
      } else if (!validarEmail(val)) {
        window.AuthVista.setFeedback('correo', 'Ingresa un formato de correo válido (ej. usuario@universidad.edu.ec)', 'error');
      } else {
        window.AuthVista.setFeedback('correo', '✓ Formato de correo válido', 'success');
      }
    });

    inputSemestre?.addEventListener('input', () => {
      if (rolSelect.value !== 'estudiante') return;
      const num = parseInt(inputSemestre.value, 10);
      if (isNaN(num) || num < 1 || num > 12) {
        window.AuthVista.setFeedback('semestre', 'El semestre debe ser un número entero entre 1 y 12', 'error');
      } else {
        window.AuthVista.limpiarFeedback('semestre');
      }
    });

    inputPassword?.addEventListener('input', validarCoincidenciaPasswords);
    inputPasswordConfirm?.addEventListener('input', validarCoincidenciaPasswords);

    rolSelect?.addEventListener('change', () => {
      window.AuthVista.toggleSemestre(rolSelect.value === 'estudiante');
    });

    formRegistro.addEventListener('submit', async (e) => {
      e.preventDefault();
      window.AuthVista.limpiarAlerta();

      const nombre = inputNombre?.value.trim();
      const correo = inputCorreo?.value.trim();
      const rol = rolSelect?.value;
      const semestreInput = inputSemestre?.value;
      const password = inputPassword?.value;
      const passwordConfirm = inputPasswordConfirm?.value;

      let tieneErrores = false;
      let primerCampoConError = null;

      if (!nombre || nombre.length > 100) {
        window.AuthVista.setFeedback('nombre', 'El nombre completo es obligatorio (máx. 100 caracteres)', 'error');
        tieneErrores = true;
        if (!primerCampoConError) primerCampoConError = inputNombre;
      }

      if (!correo || correo.length > 150 || !validarEmail(correo)) {
        window.AuthVista.setFeedback('correo', 'Ingresa un correo electrónico válido', 'error');
        tieneErrores = true;
        if (!primerCampoConError) primerCampoConError = inputCorreo;
      }

      if (rol === 'estudiante') {
        const semestreNum = parseInt(semestreInput, 10);
        if (isNaN(semestreNum) || semestreNum < 1 || semestreNum > 12) {
          window.AuthVista.setFeedback('semestre', 'El semestre debe ser un número entre 1 y 12', 'error');
          tieneErrores = true;
          if (!primerCampoConError) primerCampoConError = inputSemestre;
        }
      }

      if (!password || password.length < 8) {
        window.AuthVista.setFeedback('password', 'La contraseña debe tener al menos 8 caracteres', 'error');
        tieneErrores = true;
        if (!primerCampoConError) primerCampoConError = inputPassword;
      }

      if (!passwordConfirm || password !== passwordConfirm) {
        window.AuthVista.setFeedback('password_confirm', 'Las contraseñas ingresadas no coinciden', 'error');
        tieneErrores = true;
        if (!primerCampoConError) primerCampoConError = inputPasswordConfirm;
      }

      if (tieneErrores) {
        window.AuthVista.mostrarAlerta('Por favor corrige los campos señalados antes de continuar.', 'error');
        if (primerCampoConError) primerCampoConError.focus();
        return;
      }

      const cuerpo = { nombre, correo, rol, password };
      if (rol === 'estudiante') {
        cuerpo.semestre = parseInt(semestreInput, 10);
      }

      window.AuthVista.setBotonCargando(btnSubmit, true, 'Registrarme');

      try {
        const respuesta = await window.AuthModelo.registrar(cuerpo);
        window.AuthVista.mostrarAlerta(
          respuesta.mensaje || 'Cuenta registrada exitosamente. Redirigiendo...',
          'success'
        );

        setTimeout(() => {
          window.location.href = 'login.html';
        }, 1200);
      } catch (error) {
        window.AuthVista.mostrarAlerta(error.message || 'Error al registrar la cuenta.', 'error');
        window.AuthVista.setBotonCargando(btnSubmit, false, 'Registrarme');
      }
    });
  }
});
