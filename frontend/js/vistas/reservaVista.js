/** Vista de formulario y tablas de reservas para estudiantes y mentores. */
const ReservaVista = {
  configurarEventosEstudiante({
    fechaMinima,
    onCambiarMentor,
    onCambiarDisponibilidad,
    onCambiarTipo,
    onCambiarEspacio,
    onEnviarReserva,
    onCancelarReserva,
    onUnirseGrupal,
  } = {}) {
    window.Utilidades.configurarTabs();

    const inputFecha = document.getElementById('reserva-fecha');
    if (inputFecha && fechaMinima) {
      inputFecha.min = fechaMinima;
    }

    document.getElementById('reserva-mentor')?.addEventListener('change', () => onCambiarMentor?.());
    document.getElementById('reserva-disponibilidad')?.addEventListener('change', () => onCambiarDisponibilidad?.());
    document.getElementById('reserva-tipo')?.addEventListener('change', () => onCambiarTipo?.());
    document.getElementById('reserva-espacio')?.addEventListener('change', () => onCambiarEspacio?.());

    document.getElementById('form-reserva')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onEnviarReserva?.();
    });

    window.TablaComponente.vincularAcciones('tabla-mis-reservas-body', {
      cancelar: (id) => onCancelarReserva?.(Number(id)),
    });

    window.TablaComponente.vincularAcciones('tabla-grupales-body', {
      unirse: (id) => onUnirseGrupal?.(Number(id)),
    });
  },

  mostrarSeccionPorRol(rol) {
    const seccionEstudiante = document.getElementById('seccion-estudiante-reservas');
    const seccionMentor = document.getElementById('seccion-mentor-reservas');
    const esMentor = rol === 'mentor';

    if (seccionEstudiante) seccionEstudiante.hidden = esMentor;
    if (seccionMentor) seccionMentor.hidden = !esMentor;
  },

  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError, { duracionMs: 5000 });
  },

  activarTab(targetId) {
    window.Utilidades.activarTab(targetId);
  },

  setCargandoReserva(cargando) {
    window.Utilidades.setBotonCargando('btn-submit-reserva', cargando, 'Confirmar Reserva (+10 XP)', 'Reservando...');
  },

  obtenerMentorIdSeleccionado() {
    return Number(document.getElementById('reserva-mentor')?.value || 0);
  },

  obtenerDisponibilidadIdSeleccionada() {
    return Number(document.getElementById('reserva-disponibilidad')?.value || 0);
  },

  obtenerEspacioIdSeleccionado() {
    return Number(document.getElementById('reserva-espacio')?.value || 0);
  },

  obtenerTipoSeleccionado() {
    return document.getElementById('reserva-tipo')?.value || 'individual';
  },

  obtenerDatosFormulario() {
    const espacioVal = document.getElementById('reserva-espacio')?.value || '';
    const tipo = this.obtenerTipoSeleccionado();
    const cupo = Number(document.getElementById('reserva-cupo')?.value || 1);

    return {
      mentorId: this.obtenerMentorIdSeleccionado(),
      materiaId: Number(document.getElementById('reserva-materia')?.value || 0),
      disponibilidadId: this.obtenerDisponibilidadIdSeleccionada(),
      espacioId: espacioVal ? Number(espacioVal) : null,
      fecha: document.getElementById('reserva-fecha')?.value || '',
      horaInicio: document.getElementById('reserva-inicio')?.value || '',
      horaFin: document.getElementById('reserva-fin')?.value || '',
      tipo,
      cupoMaximo: tipo === 'individual' ? 1 : cupo,
    };
  },

  seleccionarMentor(mentorId) {
    const select = document.getElementById('reserva-mentor');
    if (select && mentorId) select.value = String(mentorId);
  },

  seleccionarMateria(materiaId) {
    const select = document.getElementById('reserva-materia');
    if (select && materiaId) select.value = String(materiaId);
  },

  seleccionarDisponibilidad(dispId) {
    const select = document.getElementById('reserva-disponibilidad');
    if (select && dispId) select.value = String(dispId);
  },

  actualizarAyudaFranja(texto) {
    const ayudaDia = document.getElementById('ayuda-dia-franja');
    if (ayudaDia) ayudaDia.textContent = texto;
  },

  aplicarFranja({ horaInicio, horaFin, fechaSugerida, ayudaTexto }) {
    const inputInicio = document.getElementById('reserva-inicio');
    const inputFin = document.getElementById('reserva-fin');
    const inputFecha = document.getElementById('reserva-fecha');

    if (inputInicio) inputInicio.value = horaInicio;
    if (inputFin) inputFin.value = horaFin;
    if (inputFecha && fechaSugerida) inputFecha.value = fechaSugerida;
    if (ayudaTexto) this.actualizarAyudaFranja(ayudaTexto);
  },

  configurarModoCupo({ esIndividual, maxCapacidad = 100 }) {
    const inputCupo = document.getElementById('reserva-cupo');
    if (!inputCupo) return;

    if (esIndividual) {
      inputCupo.value = '1';
      inputCupo.min = '1';
      inputCupo.max = '1';
      inputCupo.disabled = true;
      return;
    }

    inputCupo.disabled = false;
    inputCupo.min = '2';
    inputCupo.max = String(maxCapacidad);
    if (Number(inputCupo.value) < 2) {
      inputCupo.value = String(Math.min(5, maxCapacidad));
    } else if (Number(inputCupo.value) > maxCapacidad) {
      inputCupo.value = String(maxCapacidad);
    }
  },

  formatearEspacio(r) {
    const { escaparHtml, formatearEnlaceSeguro } = window.Utilidades;
    if (!r.espacio_nombre) {
      return '<span class="text-muted">Sin especificar</span>';
    }

    let detalle = '';
    if (r.espacio_tipo === 'virtual') {
      if (r.espacio_enlace) {
        detalle = `<small class="block-meta text-muted">${formatearEnlaceSeguro(r.espacio_enlace, 'Enlace virtual')}</small>`;
      }
    } else if (r.espacio_ubicacion) {
      detalle = `<small class="block-meta text-muted">${escaparHtml(r.espacio_ubicacion)}</small>`;
    }

    return `<strong>${escaparHtml(r.espacio_nombre)}</strong>${detalle}`;
  },

  badgeEstado(estado) {
    const { escaparHtml } = window.Utilidades;
    const clase = `badge-${estado || 'pendiente'}`;
    return `<span class="badge ${escaparHtml(clase)}">${escaparHtml(estado)}</span>`;
  },

  llenarMentores(mentores) {
    window.Utilidades.llenarSelect('reserva-mentor', mentores, {
      placeholder: '-- Selecciona un mentor --',
      mapear: (m) => ({
        value: m.id,
        label: m.semestre ? `${m.nombre} (Semestre ${m.semestre})` : m.nombre,
      }),
    });
  },

  llenarMaterias(materias) {
    window.Utilidades.llenarSelect('reserva-materia', materias, {
      placeholder: '-- Selecciona una materia --',
      mapear: (m) => ({ value: m.id, label: `${m.codigo} - ${m.nombre}` }),
    });
  },

  llenarDisponibilidades(horarios) {
    const { capitalizar } = window.Utilidades;
    window.Utilidades.llenarSelect('reserva-disponibilidad', horarios, {
      placeholder: '-- Selecciona una franja --',
      mapear: (h) => ({
        value: h.id,
        label: `${capitalizar(h.dia_semana)}: ${h.hora_inicio} - ${h.hora_fin}`,
      }),
    });
  },

  llenarEspacios(espacios) {
    window.Utilidades.llenarSelect('reserva-espacio', espacios, {
      placeholder: '-- Sin espacio asignado (opcional) --',
      mapear: (e) => ({
        value: e.id,
        label: `${e.nombre} (${e.tipo === 'fisico' ? `Aula física - Cap. ${e.capacidad}` : 'Sala virtual'})`,
      }),
    });
  },

  renderizarMisReservasEstudiante(reservas, puedeCancelarFn) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-mis-reservas-body',
      reservas,
      7,
      'Aún no tienes reservas activas.',
      (r) => {
        const puedeCancelar = typeof puedeCancelarFn === 'function' ? puedeCancelarFn(r) : false;
        const horaIni = escaparHtml(String(r.hora_inicio).slice(0, 5));
        const horaFin = escaparHtml(String(r.hora_fin).slice(0, 5));
        const accionesHtml = puedeCancelar
          ? `<button type="button" class="btn btn-danger btn-sm" data-accion="cancelar" data-id="${escaparHtml(r.id)}">Cancelar</button>`
          : '<span class="text-muted">-</span>';

        return `
          <tr>
            <td><strong>${escaparHtml(r.materia_codigo)}</strong> - ${escaparHtml(r.materia_nombre)}</td>
            <td>${escaparHtml(r.mentor_nombre)}</td>
            <td class="nowrap">${escaparHtml(r.fecha)}<br><small class="text-muted">${horaIni} - ${horaFin}</small></td>
            <td>${this.formatearEspacio(r)}</td>
            <td><span class="badge badge-rol">${escaparHtml(r.tipo)}</span><br><small>${Number(r.participantes)} / ${Number(r.cupo_maximo)}</small></td>
            <td>${this.badgeEstado(r.estado)}</td>
            <td><div class="table-actions">${accionesHtml}</div></td>
          </tr>
        `;
      }
    );
  },

  renderizarGrupalesDisponibles(reservas) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-grupales-body',
      reservas,
      7,
      'No hay tutorías grupales con cupos disponibles en este momento.',
      (r) => {
        const horaIni = escaparHtml(String(r.hora_inicio).slice(0, 5));
        const horaFin = escaparHtml(String(r.hora_fin).slice(0, 5));
        const libres = Math.max(0, Number(r.cupo_maximo) - Number(r.participantes));

        return `
          <tr>
            <td><strong>${escaparHtml(r.materia_codigo)}</strong> - ${escaparHtml(r.materia_nombre)}</td>
            <td>${escaparHtml(r.mentor_nombre)}</td>
            <td>${escaparHtml(r.solicitante_nombre)}</td>
            <td class="nowrap">${escaparHtml(r.fecha)}<br><small class="text-muted">${horaIni} - ${horaFin}</small></td>
            <td>${this.formatearEspacio(r)}</td>
            <td><strong>${Number(r.participantes)} / ${Number(r.cupo_maximo)}</strong><br><small class="text-success">${libres} cupo(s) libre(s)</small></td>
            <td><div class="table-actions"><button type="button" class="btn btn-primary btn-sm" data-accion="unirse" data-id="${escaparHtml(r.id)}">Unirse</button></div></td>
          </tr>
        `;
      }
    );
  },

  /** Registra el filtro por estado y las acciones aceptar/rechazar de la tabla del mentor (M7). */
  configurarEventosMentor({ onCambiarFiltro, onAceptar, onRechazar } = {}) {
    document.getElementById('filtro-estado-solicitudes')?.addEventListener('change', () => onCambiarFiltro?.());

    window.TablaComponente.vincularAcciones('tabla-mentor-reservas-body', {
      aceptar: (id) => onAceptar?.(Number(id)),
      rechazar: (id) => onRechazar?.(Number(id)),
    });
  },

  obtenerFiltroEstadoSolicitudes() {
    return document.getElementById('filtro-estado-solicitudes')?.value || 'pendiente';
  },

  renderizarReservasMentor(reservas) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-mentor-reservas-body',
      reservas,
      7,
      'No hay solicitudes para mostrar con este filtro.',
      (r) => {
        const horaIni = escaparHtml(String(r.hora_inicio).slice(0, 5));
        const horaFin = escaparHtml(String(r.hora_fin).slice(0, 5));
        const id = escaparHtml(r.id);
        const accionesHtml = r.estado === 'pendiente'
          ? `<button type="button" class="btn btn-primary btn-sm" data-accion="aceptar" data-id="${id}">Aceptar</button>
             <button type="button" class="btn btn-danger btn-sm" data-accion="rechazar" data-id="${id}">Rechazar</button>`
          : '<span class="text-muted">-</span>';

        return `
          <tr>
            <td><strong>${escaparHtml(r.materia_codigo)}</strong> - ${escaparHtml(r.materia_nombre)}</td>
            <td>${escaparHtml(r.solicitante_nombre)}</td>
            <td class="nowrap">${escaparHtml(r.fecha)}<br><small class="text-muted">${horaIni} - ${horaFin}</small></td>
            <td>${this.formatearEspacio(r)}</td>
            <td><span class="badge badge-rol">${escaparHtml(r.tipo)}</span> (${Number(r.participantes)} / ${Number(r.cupo_maximo)})</td>
            <td>${this.badgeEstado(r.estado)}</td>
            <td><div class="table-actions">${accionesHtml}</div></td>
          </tr>
        `;
      }
    );
  },

  /** Abre la confirmación para aceptar o rechazar; accion es 'aceptar' o 'rechazar'. */
  abrirConfirmacionSolicitud(accion, solicitud, onConfirmar) {
    const esAceptar = accion === 'aceptar';
    window.ModalComponente.confirmar({
      modalId: 'modal-confirmar-solicitud',
      mensajeId: 'confirmar-solicitud-mensaje',
      btnConfirmarId: 'btn-confirmar-solicitud',
      titulo: esAceptar ? 'Aceptar Solicitud' : 'Rechazar Solicitud',
      mensaje: esAceptar
        ? `¿Aceptar la tutoría de ${solicitud.materia_nombre} con ${solicitud.solicitante_nombre} el ${solicitud.fecha}?`
        : `¿Rechazar la tutoría de ${solicitud.materia_nombre} solicitada por ${solicitud.solicitante_nombre} el ${solicitud.fecha}?`,
      textoConfirmar: esAceptar ? 'Aceptar Solicitud' : 'Rechazar Solicitud',
      textoCargando: esAceptar ? 'Aceptando...' : 'Rechazando...',
      variante: esAceptar ? 'primary' : 'danger',
      onConfirmar,
    });
  },

  cerrarConfirmacionSolicitud() {
    window.ModalComponente.cerrar('modal-confirmar-solicitud');
  },

  abrirConfirmacionCancelar(reserva, onConfirmar) {
    window.ModalComponente.confirmar({
      modalId: 'modal-confirmar-cancelar',
      mensajeId: 'confirmar-cancelar-mensaje',
      btnConfirmarId: 'btn-confirmar-cancelar',
      titulo: 'Cancelar Participación',
      mensaje: `¿Seguro que deseas cancelar tu participación en ${reserva.materia_nombre} con ${reserva.mentor_nombre} el ${reserva.fecha}?`,
      textoConfirmar: 'Confirmar Cancelación',
      textoCargando: 'Cancelando...',
      variante: 'danger',
      onConfirmar,
    });
  },

  cerrarConfirmacionCancelar() {
    window.ModalComponente.cerrar('modal-confirmar-cancelar');
  },
};

window.ReservaVista = ReservaVista;
