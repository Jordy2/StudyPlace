/**
 * Controlador de búsqueda asíncrona de mentores por materia y día en buscar.html (RF9).
 */
const BusquedaControlador = {
  temporizador: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol(['estudiante', 'mentor', 'administrador'])) return;

    await this.cargarMaterias();

    document.getElementById('buscar-materia')?.addEventListener('change', () => this.buscar());
    document.getElementById('buscar-dia')?.addEventListener('change', () => this.buscar());
    document.getElementById('btn-limpiar-filtros')?.addEventListener('click', () => this.limpiarFiltros());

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
    const selectMateria = document.getElementById('buscar-materia');
    const selectDia = document.getElementById('buscar-dia');
    if (selectMateria) selectMateria.value = '';
    if (selectDia) selectDia.value = '';
    this.buscar();
  },

  /** Ejecuta la búsqueda con debounce de 180 ms para evitar peticiones redundantes al cambiar filtros. */
  buscar() {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(async () => {
      const materia = document.getElementById('buscar-materia')?.value || '';
      const dia = document.getElementById('buscar-dia')?.value || '';

      window.BusquedaVista.limpiarError();
      window.BusquedaVista.setCargando(true);

      try {
        const mentores = await window.BusquedaModelo.buscarMentores(materia, dia);
        const usuario = window.Layout?.obtenerUsuario();
        window.BusquedaVista.renderizarResultados(mentores, {
          esEstudiante: usuario?.rol === 'estudiante',
          materiaSeleccionada: materia,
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
