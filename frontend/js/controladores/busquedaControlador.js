/**
 * Controlador de búsqueda asíncrona de mentores por materia y día en buscar.html (RF9).
 */
const BusquedaControlador = {
  temporizador: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol(['estudiante', 'mentor', 'administrador'])) return;

    await this.cargarMaterias();

    window.BusquedaVista.configurarEventos({
      onBuscar: () => this.buscar(),
      onLimpiar: () => this.limpiarFiltros(),
    });

    await this.buscar();
  },

  async cargarMaterias() {
    try {
      const materias = await window.BusquedaModelo.listarMaterias();
      window.BusquedaVista.llenarMaterias(materias);
    } catch (e) {
      window.BusquedaVista.mostrarError(`No se pudieron cargar las materias: ${e.message}`);
    }
  },

  limpiarFiltros() {
    window.BusquedaVista.limpiarFiltrosUI();
    this.buscar();
  },

  construirUrlReserva(mentor, materiaSeleccionada) {
    const params = new URLSearchParams({ mentor_id: String(mentor.id) });
    if (materiaSeleccionada) {
      params.set('materia_id', materiaSeleccionada);
    } else if (mentor.materias?.length === 1) {
      params.set('materia_id', String(mentor.materias[0].id));
    }
    if (mentor.horarios?.length === 1) {
      params.set('disponibilidad_id', String(mentor.horarios[0].id));
    }
    return `reservas.html?${params.toString()}`;
  },

  /** Ejecuta la búsqueda con debounce de 180 ms para evitar peticiones redundantes al cambiar filtros. */
  buscar() {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(async () => {
      const { materia, dia } = window.BusquedaVista.obtenerFiltros();

      window.BusquedaVista.limpiarError();
      window.BusquedaVista.setCargando(true);

      try {
        const mentores = await window.BusquedaModelo.buscarMentores(materia, dia);
        const usuario = window.Layout?.obtenerUsuario();
        window.BusquedaVista.renderizarResultados(mentores, {
          esEstudiante: usuario?.rol === 'estudiante',
          obtenerUrlReserva: (mentor) => this.construirUrlReserva(mentor, materia),
        });
      } catch (e) {
        window.BusquedaVista.mostrarError(e.message || 'Error al buscar mentores.');
      } finally {
        window.BusquedaVista.setCargando(false);
      }
    }, 180);
  },
};

window.BusquedaControlador = BusquedaControlador;
document.addEventListener('DOMContentLoaded', () => BusquedaControlador.inicializar());
