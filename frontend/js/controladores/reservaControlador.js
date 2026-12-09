/**
 * Controlador de reservas.html: solicitudes del mentor (RF12), nuevas reservas, unión a grupales y cancelaciones (RF10, RF11).
 */
const ReservaControlador = {
  mentores: [],
  espacios: [],
  misReservas: [],
  grupalesDisponibles: [],
  solicitudesMentor: [],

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
    window.ReservaVista.mostrarSeccionPorRol(usuario.rol);

    if (usuario.rol === 'mentor') {
      window.ReservaVista.configurarEventosMentor({
        onCambiarFiltro: () => this.cargarSolicitudesMentor(),
        onAceptar: (id) => this.pedirConfirmacionSolicitud('aceptar', id),
        onRechazar: (id) => this.pedirConfirmacionSolicitud('rechazar', id),
      });
      await this.cargarSolicitudesMentor();
      return;
    }

    window.ReservaVista.configurarEventosEstudiante({
      fechaMinima: this.fechaHoyLocal(),
      onCambiarMentor: () => this.alCambiarMentor(),
      onCambiarDisponibilidad: () => this.alCambiarDisponibilidad(),
      onCambiarTipo: () => this.alCambiarTipo(),
      onCambiarEspacio: () => this.actualizarLimiteCupo(),
      onEnviarReserva: () => this.enviarReserva(),
      onCancelarReserva: (id) => {
        const reserva = this.misReservas.find((r) => Number(r.id) === id);
        if (reserva) this.pedirConfirmacionCancelar(reserva);
      },
      onUnirseGrupal: (id) => {
        const grupal = this.grupalesDisponibles.find((r) => Number(r.id) === id);
        if (grupal) this.unirseAGrupal(grupal);
      },
    });

    await this.cargarCatalogosReserva();
    this.aplicarParametrosUrl();
    await Promise.all([
      this.cargarMisReservas(),
      this.cargarGrupalesDisponibles(),
    ]);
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

    window.ReservaVista.seleccionarMentor(mentorId);
    this.alCambiarMentor();

    if (materiaId) {
      window.ReservaVista.seleccionarMateria(materiaId);
    }

    if (dispId) {
      window.ReservaVista.seleccionarDisponibilidad(dispId);
      this.alCambiarDisponibilidad();
    }
  },

  obtenerMentorSeleccionado() {
    const mentorId = window.ReservaVista.obtenerMentorIdSeleccionado();
    return this.mentores.find((m) => Number(m.id) === mentorId) || null;
  },

  alCambiarMentor() {
    const mentor = this.obtenerMentorSeleccionado();
    window.ReservaVista.llenarMaterias(mentor?.materias || []);
    window.ReservaVista.llenarDisponibilidades(mentor?.horarios || []);
    window.ReservaVista.actualizarAyudaFranja('Selecciona una franja horaria del mentor.');
  },

  alCambiarDisponibilidad() {
    const mentor = this.obtenerMentorSeleccionado();
    const dispId = window.ReservaVista.obtenerDisponibilidadIdSeleccionada();
    const franja = (mentor?.horarios || []).find((h) => Number(h.id) === dispId);

    if (!franja) {
      window.ReservaVista.actualizarAyudaFranja('Selecciona una franja horaria del mentor.');
      return;
    }

    const diaTexto = window.Utilidades.capitalizar(franja.dia_semana);
    window.ReservaVista.aplicarFranja({
      horaInicio: franja.hora_inicio,
      horaFin: franja.hora_fin,
      fechaSugerida: this.proximaFechaParaDia(franja.dia_semana),
      ayudaTexto: `La fecha debe caer en ${diaTexto} (${franja.hora_inicio} a ${franja.hora_fin}).`,
    });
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

  calcularMaxCapacidadGrupal() {
    const espacioId = window.ReservaVista.obtenerEspacioIdSeleccionado();
    const espacio = this.espacios.find((e) => Number(e.id) === espacioId);
    return espacio && espacio.tipo === 'fisico' && espacio.capacidad
      ? Math.min(100, Number(espacio.capacidad))
      : 100;
  },

  alCambiarTipo() {
    const tipo = window.ReservaVista.obtenerTipoSeleccionado();
    window.ReservaVista.configurarModoCupo({
      esIndividual: tipo === 'individual',
      maxCapacidad: this.calcularMaxCapacidadGrupal(),
    });
  },

  actualizarLimiteCupo() {
    const tipo = window.ReservaVista.obtenerTipoSeleccionado();
    if (tipo !== 'grupal') return;
    window.ReservaVista.configurarModoCupo({
      esIndividual: false,
      maxCapacidad: this.calcularMaxCapacidadGrupal(),
    });
  },

  validarFormulario(datos) {
    const {
      mentorId,
      materiaId,
      disponibilidadId,
      fecha,
      horaInicio,
      horaFin,
      tipo,
      cupoMaximo,
    } = datos;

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

    if (!window.Utilidades.Validadores.esRangoHorarioValido(horaInicio, horaFin)) {
      throw new Error('La hora de inicio debe ser anterior a la hora de fin.');
    }

    if (fecha === hoyStr) {
      const ahora = new Date();
      const horaActual = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
      if (horaInicio <= horaActual) {
        throw new Error('No puedes reservar en un horario que ya pasó.');
      }
    }

    const mentor = this.mentores.find((m) => Number(m.id) === mentorId) || null;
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

    if (tipo === 'grupal' && (cupoMaximo < 2 || cupoMaximo > 100)) {
      throw new Error('El cupo grupal debe estar entre 2 y 100.');
    }
  },

  async enviarReserva() {
    try {
      const datos = window.ReservaVista.obtenerDatosFormulario();
      this.validarFormulario(datos);

      const payload = {
        disponibilidad_id: datos.disponibilidadId,
        materia_id: datos.materiaId,
        espacio_id: datos.espacioId,
        fecha: datos.fecha,
        hora_inicio: datos.horaInicio,
        hora_fin: datos.horaFin,
        tipo: datos.tipo,
        cupo_maximo: datos.cupoMaximo,
      };

      window.ReservaVista.setCargandoReserva(true);
      const res = await window.ReservaModelo.crearReserva(payload);

      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Reserva creada correctamente.');
      await Promise.all([
        this.cargarMisReservas(),
        this.cargarGrupalesDisponibles(),
      ]);
      window.ReservaVista.activarTab('tab-mis-reservas');
    } catch (e) {
      window.ReservaVista.mostrarAlerta(e.message, true);
    } finally {
      window.ReservaVista.setCargandoReserva(false);
    }
  },

  puedeCancelarReserva(reserva) {
    return reserva?.estado === 'pendiente' || reserva?.estado === 'aceptada';
  },

  async cargarMisReservas() {
    try {
      this.misReservas = await window.ReservaModelo.listarMisReservas();
      window.ReservaVista.renderizarMisReservasEstudiante(
        this.misReservas,
        (r) => this.puedeCancelarReserva(r)
      );
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar tus reservas: ${e.message}`, true);
    }
  },

  async cargarGrupalesDisponibles() {
    try {
      this.grupalesDisponibles = await window.ReservaModelo.listarGrupalesDisponibles();
      window.ReservaVista.renderizarGrupalesDisponibles(this.grupalesDisponibles);
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar tutorías grupales: ${e.message}`, true);
    }
  },

  /** Carga las solicitudes del mentor según el filtro de estado elegido (M7). */
  async cargarSolicitudesMentor() {
    try {
      const estado = window.ReservaVista.obtenerFiltroEstadoSolicitudes();
      this.solicitudesMentor = await window.ReservaModelo.listarSolicitudes(estado);
      window.ReservaVista.renderizarReservasMentor(this.solicitudesMentor);
    } catch (e) {
      window.ReservaVista.mostrarAlerta(`Error al cargar tus solicitudes: ${e.message}`, true);
    }
  },

  pedirConfirmacionSolicitud(accion, id) {
    const solicitud = this.solicitudesMentor.find((r) => Number(r.id) === id);
    if (!solicitud) return;

    window.ReservaVista.abrirConfirmacionSolicitud(
      accion,
      solicitud,
      () => this.resolverSolicitud(accion, id)
    );
  },

  async resolverSolicitud(accion, id) {
    try {
      const res = accion === 'aceptar'
        ? await window.ReservaModelo.aceptarSolicitud(id)
        : await window.ReservaModelo.rechazarSolicitud(id);

      window.ReservaVista.cerrarConfirmacionSolicitud();
      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Solicitud actualizada correctamente.');
    } catch (e) {
      window.ReservaVista.cerrarConfirmacionSolicitud();
      window.ReservaVista.mostrarAlerta(e.message, true);
    }

    await this.cargarSolicitudesMentor();
  },

  async unirseAGrupal(reserva) {
    try {
      const res = await window.ReservaModelo.unirseReserva(reserva.id);
      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Te uniste a la tutoría grupal correctamente.');
      await Promise.all([
        this.cargarMisReservas(),
        this.cargarGrupalesDisponibles(),
      ]);
      window.ReservaVista.activarTab('tab-mis-reservas');
    } catch (e) {
      window.ReservaVista.mostrarAlerta(e.message, true);
    }
  },

  pedirConfirmacionCancelar(reserva) {
    window.ReservaVista.abrirConfirmacionCancelar(
      reserva,
      () => this.confirmarCancelacion(reserva.id)
    );
  },

  async confirmarCancelacion(reservaId) {
    try {
      const res = await window.ReservaModelo.cancelarParticipacion(reservaId);
      window.ReservaVista.cerrarConfirmacionCancelar();
      window.ReservaVista.mostrarAlerta(res?.mensaje || 'Participación cancelada correctamente.');
      await Promise.all([
        this.cargarMisReservas(),
        this.cargarGrupalesDisponibles(),
      ]);
    } catch (e) {
      window.ReservaVista.cerrarConfirmacionCancelar();
      window.ReservaVista.mostrarAlerta(e.message, true);
    }
  },
};

window.ReservaControlador = ReservaControlador;

document.addEventListener('DOMContentLoaded', () => {
  ReservaControlador.inicializar();
});
