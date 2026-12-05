/**
 * Controlador de franjas horarias del mentor en disponibilidad.html (RF7).
 */
const DisponibilidadControlador = {
  disponibilidad: [],

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol('mentor')) return;

    window.DisponibilidadVista.configurarEventos({
      onCrear: () => this.guardar(),
      onActualizar: () => this.actualizar(),
      onEditar: (id) => {
        const franja = this.disponibilidad.find((item) => Number(item.id) === id);
        window.DisponibilidadVista.abrirModalEdicion(franja);
      },
      onEliminar: (id) => this.pedirConfirmacionEliminar(id),
    });

    await this.cargarDisponibilidad();
  },

  async cargarDisponibilidad() {
    try {
      this.disponibilidad = await window.DisponibilidadModelo.listar();
      window.DisponibilidadVista.renderizarLista(this.disponibilidad);
    } catch (e) {
      window.DisponibilidadVista.mostrarAlerta(e.message, true);
    }
  },

  async guardar() {
    const datos = window.DisponibilidadVista.obtenerDatosCreacion();

    if (!window.Utilidades.Validadores.esRangoHorarioValido(datos.hora_inicio, datos.hora_fin)) {
      window.DisponibilidadVista.mostrarAlerta('La hora de inicio debe ser anterior a la hora de fin.', true);
      return;
    }

    window.DisponibilidadVista.setCargandoCreacion(true);
    try {
      await window.DisponibilidadModelo.crear(datos);
      window.DisponibilidadVista.limpiarFormularioCreacion();
      window.DisponibilidadVista.mostrarAlerta('Franja agregada.');
      await this.cargarDisponibilidad();
    } catch (err) {
      window.DisponibilidadVista.mostrarAlerta(err.message, true);
    } finally {
      window.DisponibilidadVista.setCargandoCreacion(false);
    }
  },

  async actualizar() {
    const { id, ...datos } = window.DisponibilidadVista.obtenerDatosEdicion();

    if (!window.Utilidades.Validadores.esRangoHorarioValido(datos.hora_inicio, datos.hora_fin)) {
      window.DisponibilidadVista.mostrarErrorModal('La hora de inicio debe ser anterior a la hora de fin.');
      return;
    }

    window.DisponibilidadVista.setCargandoEdicion(true);
    try {
      await window.DisponibilidadModelo.actualizar(id, datos);
      window.DisponibilidadVista.cerrarModalEdicion(false);
      window.DisponibilidadVista.mostrarAlerta('Franja actualizada.');
      await this.cargarDisponibilidad();
      window.DisponibilidadVista.enfocarBotonAgregar();
    } catch (err) {
      window.DisponibilidadVista.mostrarErrorModal(err.message);
    } finally {
      window.DisponibilidadVista.setCargandoEdicion(false);
    }
  },

  pedirConfirmacionEliminar(id) {
    const franja = this.disponibilidad.find((item) => Number(item.id) === id);
    if (!franja) return;

    window.DisponibilidadVista.abrirModalConfirmarEliminar(franja, () => this.confirmarEliminacion(id));
  },

  async confirmarEliminacion(id) {
    try {
      await window.DisponibilidadModelo.eliminar(id);
      window.DisponibilidadVista.cerrarModalConfirmarEliminar();
      window.DisponibilidadVista.mostrarAlerta('Horario eliminado.');
      await this.cargarDisponibilidad();
    } catch (err) {
      window.DisponibilidadVista.cerrarModalConfirmarEliminar();
      window.DisponibilidadVista.mostrarAlerta(err.message, true);
    }
  },
};

window.DisponibilidadControlador = DisponibilidadControlador;
document.addEventListener('DOMContentLoaded', () => DisponibilidadControlador.inicializar());
