/**
 * Controlador de reservas.html: agenda del mentor, nuevas reservas, unión a grupales y cancelaciones (RF10, RF11).
 */
const ReservaControlador = {
  mentores: [],
  espacios: [],
  reservaCancelarId: null,

  DIAS_INDICE: {
    domingo: 0,
    lunes: 1,
    martes: 2,
    miercoles: 3,
    jueves: 4,
    viernes: 5,
    sabado: 6,
  },

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol(['estudiante', 'mentor'])) return;

    const usuario = window.Layout.obtenerUsuario();
    const seccionEstudiante = document.getElementById('seccion-estudiante-reservas');
    const seccionMentor = document.getElementById('seccion-mentor-reservas');

    if (usuario.rol === 'mentor') {
      if (seccionEstudiante) seccionEstudiante.style.display = 'none';
      if (seccionMentor) seccionMentor.style.display = 'block';
      await this.cargarReservasMentor();
      return;
    }

    if (seccionEstudiante) seccionEstudiante.style.display = 'block';
    if (seccionMentor) seccionMentor.style.display = 'none';

    this.configurarEventosEstudiante();
    await this.cargarCatalogosReserva();
    this.aplicarParametrosUrl();
    await Promise.all([
      this.cargarMisReservas(),
      this.cargarGrupalesDisponibles(),
    ]);
  },

  configurarEventosEstudiante() {
    window.Utilidades.configurarTabs();

    const inputFecha = document.getElementById('reserva-fecha');
    if (inputFecha) {
      inputFecha.min = this.fechaHoyLocal();
    }

    document.getElementById('reserva-mentor')?.addEventListener('change', () => this.alCambiarMentor());
    document.getElementById('reserva-disponibilidad')?.addEventListener('change', () => this.alCambiarDisponibilidad());
    document.getElementById('reserva-tipo')?.addEventListener('change', () => this.alCambiarTipo());
    document.getElementById('reserva-espacio')?.addEventListener('change', () => this.actualizarLimiteCupo());

    document.getElementById('form-reserva')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.enviarReserva();
    });

    document.querySelectorAll('.modal-close, .btn-modal-cancelar').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.ReservaVista.cerrarModal('modal-confirmar-cancelar');
        this.reservaCancelarId = null;
      });
    });

    document.getElementById('btn-confirmar-cancelar')?.addEventListener('click', () => this.confirmarCancelacion());
  },

  activarTab(targetId) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const activo = b.dataset.target === targetId;
      b.classList.toggle('active', activo);
      b.setAttribute('aria-selected', activo ? 'true' : 'false');
      b.setAttribute('tabindex', activo ? '0' : '-1');
    });
    document.querySelectorAll('.tab-content').forEach((c) => {
      const activo = c.id === targetId;
      c.classList.toggle('active', activo);
      c.hidden = !activo;
    });
  },

  async cargarCatalogosReserva() {
    try {
      const [mentores, espacios] = await Promise.all([
        window.ReservaModelo.listarMentores(),
        window.ReservaModelo.listarEspacios(),
      ]);

      this.mentores = mentores;
      this.espacios = espacios;

      window.ReservaVista.llenarMentores(mentores);
      window.ReservaVista.llenarEspacios(espacios);
      this.alCambiarTipo();
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar mentores y espacios: ${e.message}`, true);
    }
  },

  aplicarParametrosUrl() {
    const params = new URLSearchParams(window.location.search);
    const mentorId = params.get('mentor_id');
    const materiaId = params.get('materia_id');
    const dispId = params.get('disponibilidad_id');

    if (!mentorId) return;

    const selectMentor = document.getElementById('reserva-mentor');
    if (selectMentor) {
      selectMentor.value = mentorId;
      this.alCambiarMentor();
    }

    if (materiaId) {
      const selectMateria = document.getElementById('reserva-materia');
      if (selectMateria) selectMateria.value = materiaId;
    }

    if (dispId) {
      const selectDisp = document.getElementById('reserva-disponibilidad');
      if (selectDisp) {
        selectDisp.value = dispId;
        this.alCambiarDisponibilidad();
      }
    }
  },

  obtenerMentorSeleccionado() {
    const mentorId = Number(document.getElementById('reserva-mentor')?.value || 0);
    return this.mentores.find((m) => Number(m.id) === mentorId) || null;
  },

  alCambiarMentor() {
    const mentor = this.obtenerMentorSeleccionado();
    window.ReservaVista.llenarMaterias(mentor?.materias || []);
    window.ReservaVista.llenarDisponibilidades(mentor?.horarios || []);

    const ayudaDia = document.getElementById('ayuda-dia-franja');
    if (ayudaDia) ayudaDia.textContent = 'Selecciona una franja horaria del mentor.';
  },

  alCambiarDisponibilidad() {
    const mentor = this.obtenerMentorSeleccionado();
    const dispId = Number(document.getElementById('reserva-disponibilidad')?.value || 0);
    const franja = (mentor?.horarios || []).find((h) => Number(h.id) === dispId);

    const inputInicio = document.getElementById('reserva-inicio');
    const inputFin = document.getElementById('reserva-fin');
    const inputFecha = document.getElementById('reserva-fecha');
    const ayudaDia = document.getElementById('ayuda-dia-franja');

    if (!franja) {
      if (ayudaDia) ayudaDia.textContent = 'Selecciona una franja horaria del mentor.';
      return;
    }

    if (inputInicio) inputInicio.value = franja.hora_inicio;
    if (inputFin) inputFin.value = franja.hora_fin;

    if (ayudaDia) {
      ayudaDia.textContent = `La fecha debe caer en ${window.ReservaVista.capitalizar(franja.dia_semana)} (${franja.hora_inicio} a ${franja.hora_fin}).`;
    }

    if (inputFecha) {
      inputFecha.value = this.proximaFechaParaDia(franja.dia_semana);
    }
  },

  fechaHoyLocal() {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  /** Calcula la fecha local (YYYY-MM-DD) más próxima para el día de la franja seleccionada. */
  proximaFechaParaDia(diaSemana) {
    const objetivo = this.DIAS_INDICE[diaSemana];
    if (objetivo === undefined) return '';

    const hoy = new Date();
    const actual = hoy.getDay();
    let delta = (objetivo - actual + 7) % 7;
    if (delta === 0) delta = 7;

    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + delta);
    const yyyy = fecha.getFullYear();
    const mm = String(fecha.getMonth() + 1).padStart(2, '0');
    const dd = String(fecha.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  },

  alCambiarTipo() {
    const tipo = document.getElementById('reserva-tipo')?.value || 'individual';
    const inputCupo = document.getElementById('reserva-cupo');
    if (!inputCupo) return;

    if (tipo === 'individual') {
      inputCupo.value = '1';
      inputCupo.min = '1';
      inputCupo.max = '1';
      inputCupo.disabled = true;
    } else {
      inputCupo.disabled = false;
      inputCupo.min = '2';
      if (Number(inputCupo.value) < 2) inputCupo.value = '5';
      this.actualizarLimiteCupo();
    }
  },

  actualizarLimiteCupo() {
    const tipo = document.getElementById('reserva-tipo')?.value || 'individual';
    const inputCupo = document.getElementById('reserva-cupo');
    const espacioId = Number(document.getElementById('reserva-espacio')?.value || 0);
    if (!inputCupo || tipo !== 'grupal') return;

    const espacio = this.espacios.find((e) => Number(e.id) === espacioId);
    const maxCapacidad = espacio && espacio.tipo === 'fisico' && espacio.capacidad
      ? Math.min(100, Number(espacio.capacidad))
      : 100;

    inputCupo.max = String(maxCapacidad);
    if (Number(inputCupo.value) > maxCapacidad) {
      inputCupo.value = String(maxCapacidad);
    }
  },

  validarFormulario() {
    const mentorId = Number(document.getElementById('reserva-mentor')?.value || 0);
    const materiaId = Number(document.getElementById('reserva-materia')?.value || 0);
    const disponibilidadId = Number(document.getElementById('reserva-disponibilidad')?.value || 0);
    const fecha = document.getElementById('reserva-fecha')?.value || '';
    const horaInicio = document.getElementById('reserva-inicio')?.value || '';
    const horaFin = document.getElementById('reserva-fin')?.value || '';
    const tipo = document.getElementById('reserva-tipo')?.value || 'individual';
    const cupo = Number(document.getElementById('reserva-cupo')?.value || 1);

    if (!mentorId || !materiaId || !disponibilidadId) {
      throw new Error('Selecciona mentor, materia y franja horaria.');
    }

    if (!fecha) {
      throw new Error('Selecciona la fecha de la tutoría.');
    }

    const hoyStr = this.fechaHoyLocal();
    if (fecha < hoyStr) {
      throw new Error('No puedes reservar en una fecha pasada.');
    }

    if (!horaInicio || !horaFin || horaInicio >= horaFin) {
      throw new Error('La hora de inicio debe ser anterior a la hora de fin.');
    }

    if (fecha === hoyStr) {
      const ahora = new Date();
      const horaActual = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
      if (horaInicio <= horaActual) {
        throw new Error('No puedes reservar en un horario que ya pasó.');
      }
    }

    const mentor = this.obtenerMentorSeleccionado();
    const franja = (mentor?.horarios || []).find((h) => Number(h.id) === disponibilidadId);
    if (franja) {
      const [y, m, d] = fecha.split('-').map(Number);
      const diaFecha = new Date(y, m - 1, d).getDay();
      if (diaFecha !== this.DIAS_INDICE[franja.dia_semana]) {
        throw new Error(`La fecha seleccionada no corresponde al día ${franja.dia_semana} de la franja.`);
      }
      if (horaInicio < franja.hora_inicio || horaFin > franja.hora_fin) {
        throw new Error(`El horario debe estar dentro de la franja (${franja.hora_inicio} - ${franja.hora_fin}).`);
      }
    }

    if (tipo === 'grupal' && (cupo < 2 || cupo > 100)) {
      throw new Error('El cupo grupal debe estar entre 2 y 100.');
    }
  },

  async enviarReserva() {
    const btn = document.getElementById('btn-submit-reserva');

    try {
      this.validarFormulario();

      const espacioVal = document.getElementById('reserva-espacio')?.value || '';
      const tipo = document.getElementById('reserva-tipo')?.value || 'individual';

      const payload = {
        disponibilidad_id: Number(document.getElementById('reserva-disponibilidad').value),
        materia_id: Number(document.getElementById('reserva-materia').value),
        espacio_id: espacioVal ? Number(espacioVal) : null,
        fecha: document.getElementById('reserva-fecha').value,
        hora_inicio: document.getElementById('reserva-inicio').value,
        hora_fin: document.getElementById('reserva-fin').value,
        tipo,
        cupo_maximo: tipo === 'individual' ? 1 : Number(document.getElementById('reserva-cupo').value),
      };

      if (btn) btn.disabled = true;
      const res = await window.ReservaModelo.crearReserva(payload);

      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Reserva creada correctamente.');
      await Promise.all([
        this.cargarMisReservas(),
        this.cargarGrupalesDisponibles(),
      ]);
      this.activarTab('tab-mis-reservas');
    } catch (e) {
      window.ReservaVista.mostrarAlerta(e.message, true);
    } finally {
      if (btn) btn.disabled = false;
    }
  },

  async cargarMisReservas() {
    try {
      const reservas = await window.ReservaModelo.listarMisReservas();
      window.ReservaVista.renderizarMisReservasEstudiante(reservas, (r) => this.pedirConfirmacionCancelar(r));
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar tus reservas: ${e.message}`, true);
    }
  },

  async cargarGrupalesDisponibles() {
    try {
      const grupales = await window.ReservaModelo.listarGrupalesDisponibles();
      window.ReservaVista.renderizarGrupalesDisponibles(grupales, (r) => this.unirseAGrupal(r));
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar tutorías grupales: ${e.message}`, true);
    }
  },

  async cargarReservasMentor() {
    try {
      const reservas = await window.ReservaModelo.listarMisReservas();
      window.ReservaVista.renderizarReservasMentor(reservas);
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar tu agenda de reservas: ${e.message}`, true);
    }
  },

  async unirseAGrupal(reserva) {
    try {
      const res = await window.ReservaModelo.unirseReserva(reserva.id);
      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Te uniste a la tutoría grupal correctamente.');
      await Promise.all([
        this.cargarMisReservas(),
        this.cargarGrupalesDisponibles(),
      ]);
      this.activarTab('tab-mis-reservas');
    } catch (e) {
      window.ReservaVista.mostrarAlerta(e.message, true);
    }
  },

  pedirConfirmacionCancelar(reserva) {
    this.reservaCancelarId = reserva.id;
    const msg = document.getElementById('confirmar-cancelar-mensaje');
    if (msg) {
      msg.textContent = `¿Seguro que deseas cancelar tu participación en ${reserva.materia_nombre} con ${reserva.mentor_nombre} el ${reserva.fecha}?`;
    }
    window.ReservaVista.abrirModal('modal-confirmar-cancelar', 'btn-confirmar-cancelar');
  },

  async confirmarCancelacion() {
    if (!this.reservaCancelarId) return;

    const btn = document.getElementById('btn-confirmar-cancelar');
    if (btn) btn.disabled = true;

    try {
      const res = await window.ReservaModelo.cancelarParticipacion(this.reservaCancelarId);
      window.ReservaVista.cerrarModal('modal-confirmar-cancelar');
      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Participación cancelada correctamente.');
      this.reservaCancelarId = null;
      await Promise.all([
        this.cargarMisReservas(),
        this.cargarGrupalesDisponibles(),
      ]);
    } catch (e) {
      window.ReservaVista.cerrarModal('modal-confirmar-cancelar');
      window.ReservaVista.mostrarAlerta(e.message, true);
    } finally {
      if (btn) btn.disabled = false;
    }
  },
};

window.ReservaControlador = ReservaControlador;

document.addEventListener('DOMContentLoaded', () => {
  ReservaControlador.inicializar();
});
