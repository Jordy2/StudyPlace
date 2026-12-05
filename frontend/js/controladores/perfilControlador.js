/**
 * Controlador de perfil.html: edición de cuenta, contraseña y materias dominadas del mentor (RF5).
 */
const PerfilControlador = {
  perfilActual: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol(['estudiante', 'mentor', 'administrador'])) return;

    window.PerfilVista.configurarEventos({
      onGuardarPerfil: () => this.guardarPerfil(),
      onGuardarMaterias: () => this.guardarMaterias(),
      onFiltrarMaterias: (termino) => window.PerfilVista.filtrarMateriasVisual(termino),
      onMarcarTodas: (seleccionar) => window.PerfilVista.marcarTodasMaterias(seleccionar),
    });

    await this.cargarDatos();
  },

  async cargarDatos() {
    try {
      const datos = await window.PerfilModelo.obtenerPerfil();
      if (!datos || !datos.usuario) {
        throw new Error('No se pudo recuperar la información del perfil.');
      }

      this.perfilActual = datos;
      window.PerfilVista.renderizarDatosUsuario(datos.usuario);

      if (datos.usuario.rol === 'mentor') {
        window.PerfilVista.renderizarMaterias(
          datos.catalogo_materias || [],
          datos.materias_ids || []
        );
      }
    } catch (error) {
      window.PerfilVista.mostrarAlerta(
        error.message || 'Error al cargar los datos del perfil.',
        true
      );
    }
  },

  async guardarPerfil() {
    const { nombre, correo, semestre, password, passwordConfirm } = window.PerfilVista.obtenerDatosPerfil();
    const rol = this.perfilActual?.usuario?.rol;
    const { Validadores } = window.Utilidades;

    if (!Validadores.esTextoEnRango(nombre, 1, 100)) {
      window.PerfilVista.mostrarAlerta('El nombre completo es obligatorio y no puede exceder los 100 caracteres.', true);
      return;
    }

    if (!Validadores.esTextoEnRango(correo, 1, 150) || !Validadores.esEmailValido(correo)) {
      window.PerfilVista.mostrarAlerta('Por favor ingresa un correo electrónico válido.', true);
      return;
    }

    if (rol === 'estudiante' && !Validadores.esSemestreValido(semestre)) {
      window.PerfilVista.mostrarAlerta('El semestre debe ser un número entero entre 1 y 12.', true);
      return;
    }

    if (password && password.trim() !== '') {
      if (!Validadores.esPasswordValida(password)) {
        window.PerfilVista.mostrarAlerta('La nueva contraseña debe tener al menos 8 caracteres.', true);
        return;
      }

      if (!passwordConfirm || password !== passwordConfirm) {
        window.PerfilVista.mostrarAlerta('Las contraseñas ingresadas no coinciden.', true);
        return;
      }
    }

    const payload = { nombre, correo };
    if (rol === 'estudiante') {
      payload.semestre = parseInt(semestre, 10);
    }
    if (password && password.trim() !== '') {
      payload.password = password;
      payload.password_confirm = passwordConfirm;
    }

    window.PerfilVista.setBotonCargando(true, 'perfil');

    try {
      const res = await window.PerfilModelo.actualizarPerfil(payload);
      const datosActualizados = res?.datos;

      if (datosActualizados?.usuario) {
        this.perfilActual = datosActualizados;
        window.Layout?.actualizarUsuario(datosActualizados.usuario);
        window.PerfilVista.renderizarDatosUsuario(datosActualizados.usuario);
        window.PerfilVista.limpiarCamposPassword();
        window.PerfilVista.mostrarAlerta(
          res.mensaje || 'Datos de la cuenta actualizados exitosamente.',
          false
        );
      }
    } catch (error) {
      window.PerfilVista.mostrarAlerta(
        error.message || 'Error al actualizar el perfil.',
        true
      );
    } finally {
      window.PerfilVista.setBotonCargando(false, 'perfil');
    }
  },

  async guardarMaterias() {
    const materiasSeleccionadas = window.PerfilVista.obtenerMateriasSeleccionadas();
    window.PerfilVista.setBotonCargando(true, 'materias');

    try {
      const res = await window.PerfilModelo.actualizarPerfil({ materias: materiasSeleccionadas });
      const datosActualizados = res?.datos;

      if (datosActualizados) {
        this.perfilActual = datosActualizados;

        if (datosActualizados.usuario?.rol === 'mentor') {
          window.PerfilVista.renderizarMaterias(
            datosActualizados.catalogo_materias || [],
            datosActualizados.materias_ids || []
          );
        }

        window.PerfilVista.mostrarAlerta(
          'Materias dominadas actualizadas exitosamente.',
          false
        );
      }
    } catch (error) {
      window.PerfilVista.mostrarAlerta(
        error.message || 'Error al guardar materias dominadas.',
        true
      );
    } finally {
      window.PerfilVista.setBotonCargando(false, 'materias');
    }
  },
};

window.PerfilControlador = PerfilControlador;

document.addEventListener('DOMContentLoaded', () => {
  PerfilControlador.inicializar();
});
