/**
 * Controlador de perfil.html: edición de cuenta, contraseña y materias dominadas del mentor (RF5).
 */
const PerfilControlador = {
  perfilActual: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol(['estudiante', 'mentor', 'administrador'])) return;

    this.configurarEventos();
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

  configurarEventos() {
    window.Utilidades.inicializarTogglePasswords();

    const formPerfil = document.getElementById('form-perfil');
    if (formPerfil) {
      formPerfil.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.guardarPerfil();
      });
    }

    const formMaterias = document.getElementById('form-materias');
    if (formMaterias) {
      formMaterias.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.guardarMaterias();
      });
    }

    const inputFiltro = document.getElementById('filtro-materias');
    if (inputFiltro) {
      inputFiltro.addEventListener('input', (e) => {
        window.PerfilVista.filtrarMateriasVisual(e.target.value);
      });
    }

    document.getElementById('btn-seleccionar-todas')?.addEventListener('click', () => {
      window.PerfilVista.marcarTodasMaterias(true);
    });

    document.getElementById('btn-deseleccionar-todas')?.addEventListener('click', () => {
      window.PerfilVista.marcarTodasMaterias(false);
    });
  },

  async guardarPerfil() {
    const nombre = document.getElementById('nombre')?.value.trim();
    const correo = document.getElementById('correo')?.value.trim();
    const semestre = document.getElementById('semestre')?.value;
    const password = document.getElementById('password')?.value;
    const passwordConfirm = document.getElementById('password_confirm')?.value;

    const rol = this.perfilActual?.usuario?.rol;

    // Validaciones del lado del cliente
    if (!nombre || nombre.length > 100) {
      window.PerfilVista.mostrarAlerta('El nombre completo es obligatorio y no puede exceder los 100 caracteres.', true);
      return;
    }

    if (!correo || correo.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      window.PerfilVista.mostrarAlerta('Por favor ingresa un correo electrónico válido.', true);
      return;
    }

    if (rol === 'estudiante') {
      const semestreNum = parseInt(semestre, 10);
      if (isNaN(semestreNum) || semestreNum < 1 || semestreNum > 12) {
        window.PerfilVista.mostrarAlerta('El semestre debe ser un número entero entre 1 y 12.', true);
        return;
      }
    }

    if (password && password.trim() !== '') {
      if (password.length < 8) {
        window.PerfilVista.mostrarAlerta('La nueva contraseña debe tener al menos 8 caracteres.', true);
        return;
      }

      if (!passwordConfirm || password !== passwordConfirm) {
        window.PerfilVista.mostrarAlerta('Las contraseñas ingresadas no coinciden.', true);
        return;
      }
    }

    const payload = {
      nombre,
      correo,
    };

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

      if (datosActualizados && datosActualizados.usuario) {
        this.perfilActual = datosActualizados;

        // Actualizar en localStorage y layout global
        const storageKey = window.API_CONFIG?.USER_KEY || 'studyplace_user';
        localStorage.setItem(storageKey, JSON.stringify(datosActualizados.usuario));

        if (window.Layout) {
          window.Layout.usuarioActual = datosActualizados.usuario;
        }

        if (window.MenuComponente) {
          window.MenuComponente.renderizar('menu-navegacion', datosActualizados.usuario);
        }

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
    const payload = {
      materias: materiasSeleccionadas,
    };

    window.PerfilVista.setBotonCargando(true, 'materias');

    try {
      const res = await window.PerfilModelo.actualizarPerfil(payload);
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
