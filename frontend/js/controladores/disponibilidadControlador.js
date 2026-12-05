/**
 * Controlador de franjas horarias del mentor en disponibilidad.html (RF7).
 */
const DisponibilidadControlador = {
  disponibilidad: [],
  idAEliminar: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol('mentor')) return;

    this.configurarEventos();
    await this.cargarDisponibilidad();
  },

  configurarEventos() {
    document.getElementById('form-disponibilidad')?.addEventListener('submit', (e) => this.guardar(e));
    document.getElementById('form-editar-disponibilidad')?.addEventListener('submit', (e) => this.actualizar(e));

    document.querySelectorAll('#modal-editar-disponibilidad .modal-close, #modal-editar-disponibilidad .btn-cancelar-edicion')
      .forEach((boton) => boton.addEventListener('click', () => window.DisponibilidadVista.cerrarModalEdicion()));

    document.querySelectorAll('#modal-confirmar-eliminar-disponibilidad .modal-close, #modal-confirmar-eliminar-disponibilidad .btn-modal-cancelar')
      .forEach((boton) => boton.addEventListener('click', () => {
        this.idAEliminar = null;
        window.DisponibilidadVista.cerrarModalConfirmarEliminar();
      }));

    document.getElementById('btn-confirmar-eliminar-disp')?.addEventListener('click', () => this.confirmarEliminacion());

    document.getElementById('tabla-disponibilidad')?.addEventListener('click', (e) => {
      const boton = e.target.closest('button[data-accion]');
      if (!boton) return;
      const id = Number(boton.dataset.id);
      if (boton.dataset.accion === 'editar') {
        const franja = this.disponibilidad.find((item) => Number(item.id) === id);
        window.DisponibilidadVista.abrirModalEdicion(franja);
      }
      if (boton.dataset.accion === 'eliminar') {
        this.pedirConfirmacionEliminar(id);
      }
    });
  },

  async cargarDisponibilidad() {
    try {
      this.disponibilidad = await window.DisponibilidadModelo.listar();
      window.DisponibilidadVista.renderizarLista(this.disponibilidad);
    } catch (e) {
      window.DisponibilidadVista.mostrarAlerta(e.message, true);
    }
  },

  async guardar(e) {
    e.preventDefault();
    const datos = {
      dia_semana: document.getElementById('disponibilidad-dia').value,
      hora_inicio: document.getElementById('disponibilidad-inicio').value,
      hora_fin: document.getElementById('disponibilidad-fin').value,
    };

    if (!datos.hora_inicio || !datos.hora_fin || datos.hora_inicio >= datos.hora_fin) {
      window.DisponibilidadVista.mostrarAlerta('La hora de inicio debe ser anterior a la hora de fin.', true);
      return;
    }

    try {
      await window.DisponibilidadModelo.crear(datos);
      document.getElementById('form-disponibilidad')?.reset();
      window.DisponibilidadVista.mostrarAlerta('Franja agregada.');
      await this.cargarDisponibilidad();
    } catch (err) {
      window.DisponibilidadVista.mostrarAlerta(err.message, true);
    }
  },

  async actualizar(e) {
    e.preventDefault();
    const id = document.getElementById('editar-disponibilidad-id').value;
    const datos = {
      dia_semana: document.getElementById('editar-disponibilidad-dia').value,
      hora_inicio: document.getElementById('editar-disponibilidad-inicio').value,
      hora_fin: document.getElementById('editar-disponibilidad-fin').value,
    };

    if (!datos.hora_inicio || !datos.hora_fin || datos.hora_inicio >= datos.hora_fin) {
      window.DisponibilidadVista.mostrarErrorModal('La hora de inicio debe ser anterior a la hora de fin.');
      return;
    }

    try {
      await window.DisponibilidadModelo.actualizar(id, datos);
      window.DisponibilidadVista.cerrarModalEdicion(false);
      window.DisponibilidadVista.mostrarAlerta('Franja actualizada.');
      await this.cargarDisponibilidad();
      document.getElementById('btn-guardar-disponibilidad')?.focus();
    } catch (err) {
      window.DisponibilidadVista.mostrarErrorModal(err.message);
    }
  },

  pedirConfirmacionEliminar(id) {
    const franja = this.disponibilidad.find((item) => Number(item.id) === id);
    if (!franja) return;
    this.idAEliminar = id;
    window.DisponibilidadVista.abrirModalConfirmarEliminar(franja);
  },

  async confirmarEliminacion() {
    if (!this.idAEliminar) return;
    const id = this.idAEliminar;
    const btn = document.getElementById('btn-confirmar-eliminar-disp');
    if (btn) btn.disabled = true;

    try {
      await window.DisponibilidadModelo.eliminar(id);
      window.DisponibilidadVista.cerrarModalConfirmarEliminar();
      window.DisponibilidadVista.mostrarAlerta('Horario eliminado.');
      await this.cargarDisponibilidad();
    } catch (err) {
      window.DisponibilidadVista.cerrarModalConfirmarEliminar();
      window.DisponibilidadVista.mostrarAlerta(err.message, true);
    } finally {
      this.idAEliminar = null;
      if (btn) btn.disabled = false;
    }
  },
};

window.DisponibilidadControlador = DisponibilidadControlador;
document.addEventListener('DOMContentLoaded', () => DisponibilidadControlador.inicializar());
