/**
 * Controlador de eventos y validación en tiempo real para login.html y registro.html.
 */
const AuthControlador = {
  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (window.Layout?.redirigirSiAutenticado()) return;

    if (window.AuthVista.esLogin()) {
      window.AuthVista.configurarEventosLogin({
        onSubmit: () => this.enviarLogin(),
      });
    }

    if (window.AuthVista.esRegistro()) {
      window.AuthVista.configurarEventosRegistro({
        onSubmit: () => this.enviarRegistro(),
        onBlurNombre: (val) => this.validarNombreEnVivo(val),
        onInputCorreo: (val) => this.validarCorreoEnVivo(val),
        onInputSemestre: (val) => this.validarSemestreEnVivo(val),
        onInputPasswords: () => this.validarCoincidenciaPasswords(),
        onChangeRol: (rol) => window.AuthVista.toggleSemestre(rol === 'estudiante'),
      });
    }
  },

  async enviarLogin() {
    window.AuthVista.limpiarAlerta();
    const { correo, password } = window.AuthVista.obtenerDatosLogin();

    if (!correo || !password) {
      window.AuthVista.mostrarAlerta('Por favor completa todos los campos requeridos.', 'error');
      return;
    }

    window.AuthVista.setBotonCargando(true, 'Iniciar Sesión');

    try {
      const respuesta = await window.AuthModelo.login(correo, password);
      if (!respuesta?.datos?.token) {
        throw new Error('Respuesta de sesión inválida.');
      }

      window.Layout?.actualizarUsuario(respuesta.datos.usuario || null, respuesta.datos.token);
      window.AuthVista.mostrarAlerta('Inicio de sesión exitoso. Redirigiendo...', 'success');

      const rutaInicio = window.Layout?.obtenerRutas().inicio || '../index.html';
      setTimeout(() => {
        window.location.href = rutaInicio;
      }, 800);
    } catch (error) {
      window.AuthVista.mostrarAlerta(error.message || 'Error al iniciar sesión.', 'error');
      window.AuthVista.setBotonCargando(false, 'Iniciar Sesión');
    }
  },

  validarNombreEnVivo(valor) {
    if (!String(valor ?? '').trim()) {
      window.AuthVista.setFeedback('nombre', 'El nombre completo es obligatorio', 'error');
    } else {
      window.AuthVista.limpiarFeedback('nombre');
    }
  },

  validarCorreoEnVivo(valor) {
    const limpio = String(valor ?? '').trim();
    if (!limpio) {
      window.AuthVista.limpiarFeedback('correo');
    } else if (!window.Utilidades.Validadores.esEmailValido(limpio)) {
      window.AuthVista.setFeedback('correo', 'Ingresa un formato de correo válido (ej. usuario@universidad.edu.ec)', 'error');
    } else {
      window.AuthVista.setFeedback('correo', 'Formato de correo válido', 'success');
    }
  },

  validarSemestreEnVivo(valor) {
    const { rol } = window.AuthVista.obtenerDatosRegistro();
    if (rol !== 'estudiante') return;

    if (!window.Utilidades.Validadores.esSemestreValido(valor)) {
      window.AuthVista.setFeedback('semestre', 'El semestre debe ser un número entero entre 1 y 12', 'error');
    } else {
      window.AuthVista.limpiarFeedback('semestre');
    }
  },

  validarCoincidenciaPasswords() {
    const { password, passwordConfirm } = window.AuthVista.obtenerDatosRegistro();
    const { esPasswordValida } = window.Utilidades.Validadores;

    if (password.length === 0) {
      window.AuthVista.limpiarFeedback('password');
    } else if (!esPasswordValida(password)) {
      window.AuthVista.setFeedback('password', `La contraseña debe tener al menos 8 caracteres (llevas ${password.length})`, 'error');
    } else {
      window.AuthVista.setFeedback('password', 'Longitud de contraseña correcta', 'success');
    }

    if (passwordConfirm.length === 0) {
      window.AuthVista.limpiarFeedback('password_confirm');
    } else if (password !== passwordConfirm) {
      window.AuthVista.setFeedback('password_confirm', 'Las contraseñas ingresadas no coinciden', 'error');
    } else if (!esPasswordValida(password)) {
      window.AuthVista.setFeedback('password_confirm', 'Las contraseñas coinciden pero deben tener al menos 8 caracteres', 'error');
    } else {
      window.AuthVista.setFeedback('password_confirm', 'Las contraseñas coinciden', 'success');
    }
  },

  async enviarRegistro() {
    window.AuthVista.limpiarAlerta();
    const { Validadores } = window.Utilidades;
    const { nombre, correo, rol, semestre, password, passwordConfirm } = window.AuthVista.obtenerDatosRegistro();

    let primerCampoError = null;

    if (!Validadores.esTextoEnRango(nombre, 1, 100)) {
      window.AuthVista.setFeedback('nombre', 'El nombre completo es obligatorio (máx. 100 caracteres)', 'error');
      if (!primerCampoError) primerCampoError = 'nombre';
    }

    if (!Validadores.esTextoEnRango(correo, 1, 150) || !Validadores.esEmailValido(correo)) {
      window.AuthVista.setFeedback('correo', 'Ingresa un correo electrónico válido', 'error');
      if (!primerCampoError) primerCampoError = 'correo';
    }

    if (rol === 'estudiante' && !Validadores.esSemestreValido(semestre)) {
      window.AuthVista.setFeedback('semestre', 'El semestre debe ser un número entre 1 y 12', 'error');
      if (!primerCampoError) primerCampoError = 'semestre';
    }

    if (!Validadores.esPasswordValida(password)) {
      window.AuthVista.setFeedback('password', 'La contraseña debe tener al menos 8 caracteres', 'error');
      if (!primerCampoError) primerCampoError = 'password';
    }

    if (!passwordConfirm || password !== passwordConfirm) {
      window.AuthVista.setFeedback('password_confirm', 'Las contraseñas ingresadas no coinciden', 'error');
      if (!primerCampoError) primerCampoError = 'password_confirm';
    }

    if (primerCampoError) {
      window.AuthVista.mostrarAlerta('Por favor corrige los campos señalados antes de continuar.', 'error');
      window.AuthVista.enfocarCampo(primerCampoError);
      return;
    }

    const cuerpo = { nombre, correo, rol, password };
    if (rol === 'estudiante') {
      cuerpo.semestre = parseInt(semestre, 10);
    }

    window.AuthVista.setBotonCargando(true, 'Registrarme');

    try {
      const respuesta = await window.AuthModelo.registrar(cuerpo);
      window.AuthVista.mostrarAlerta(
        respuesta.mensaje || 'Cuenta registrada exitosamente. Redirigiendo...',
        'success'
      );

      const rutaLogin = window.Layout?.obtenerRutas().login || 'login.html';
      setTimeout(() => {
        window.location.href = rutaLogin;
      }, 1200);
    } catch (error) {
      window.AuthVista.mostrarAlerta(error.message || 'Error al registrar la cuenta.', 'error');
      window.AuthVista.setBotonCargando(false, 'Registrarme');
    }
  },
};

window.AuthControlador = AuthControlador;

document.addEventListener('DOMContentLoaded', () => {
  AuthControlador.inicializar();
});
