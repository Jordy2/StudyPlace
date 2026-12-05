/** Vista de formulario y tablas de reservas para estudiantes y mentores. */
const ReservaVista = {
  escaparHtml(texto) {
    return window.Utilidades.escaparHtml(texto);
  },

  capitalizar(texto) {
    return window.Utilidades.capitalizar(texto);
  },

  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError, { duracionMs: 5000 });
  },

  abrirModal(modalId, focoInicialId = null) {
    window.Utilidades.Modal.abrir(modalId, focoInicialId);
  },

  cerrarModal(modalId) {
    window.Utilidades.Modal.cerrar(modalId);
  },

  formatearEspacio(r) {
    if (!r.espacio_nombre) {
      return '<span class="text-muted">Sin especificar</span>';
    }
    let detalle = '';
    if (r.espacio_tipo === 'virtual') {
      if (r.espacio_enlace) {
        const urlSegura = window.Utilidades.esUrlWebSegura(r.espacio_enlace);
        detalle = urlSegura
          ? `<small class="block-meta"><a href="${this.escaparHtml(urlSegura)}" target="_blank" rel="noopener noreferrer">Enlace virtual</a></small>`
          : `<small class="block-meta text-muted">${this.escaparHtml(r.espacio_enlace)}</small>`;
      }
    } else if (r.espacio_ubicacion) {
      detalle = `<small class="block-meta text-muted">${this.escaparHtml(r.espacio_ubicacion)}</small>`;
    }

    return `<strong>${this.escaparHtml(r.espacio_nombre)}</strong>${detalle}`;
  },

  badgeEstado(estado) {
    const clase = `badge-${estado || 'pendiente'}`;
    return `<span class="badge ${this.escaparHtml(clase)}">${this.escaparHtml(estado)}</span>`;
  },

  llenarMentores(mentores) {
    const select = document.getElementById('reserva-mentor');
    if (!select) return;

    select.innerHTML = '<option value="">-- Selecciona un mentor --</option>';
    mentores.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = String(m.id);
      opt.textContent = m.semestre ? `${m.nombre} (Semestre ${m.semestre})` : m.nombre;
      select.appendChild(opt);
    });
  },

  llenarMaterias(materias) {
    const select = document.getElementById('reserva-materia');
    if (!select) return;

    select.innerHTML = '<option value="">-- Selecciona una materia --</option>';
    (materias || []).forEach((m) => {
      const opt = document.createElement('option');
      opt.value = String(m.id);
      opt.textContent = `${m.codigo} - ${m.nombre}`;
      select.appendChild(opt);
    });
  },

  llenarDisponibilidades(horarios) {
    const select = document.getElementById('reserva-disponibilidad');
    if (!select) return;

    select.innerHTML = '<option value="">-- Selecciona una franja --</option>';
    (horarios || []).forEach((h) => {
      const opt = document.createElement('option');
      opt.value = String(h.id);
      opt.textContent = `${this.capitalizar(h.dia_semana)}: ${h.hora_inicio} - ${h.hora_fin}`;
      select.appendChild(opt);
    });
  },

  llenarEspacios(espacios) {
    const select = document.getElementById('reserva-espacio');
    if (!select) return;

    select.innerHTML = '<option value="">-- Sin espacio asignado (opcional) --</option>';
    (espacios || []).forEach((e) => {
      const opt = document.createElement('option');
      opt.value = String(e.id);
      const info = e.tipo === 'fisico'
        ? `Aula física - Cap. ${e.capacidad}`
        : 'Sala virtual';
      opt.textContent = `${e.nombre} (${info})`;
      select.appendChild(opt);
    });
  },

  renderizarMisReservasEstudiante(reservas, onCancelar) {
    const tbody = document.getElementById('tabla-mis-reservas-body');
    if (!tbody) return;

    if (!reservas || reservas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Aún no tienes reservas activas.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    reservas.forEach((r) => {
      const tr = document.createElement('tr');
      const puedeCancelar = r.estado === 'pendiente' || r.estado === 'aceptada';
      const horaIni = this.escaparHtml(String(r.hora_inicio).slice(0, 5));
      const horaFin = this.escaparHtml(String(r.hora_fin).slice(0, 5));

      tr.innerHTML = `
        <td><strong>${this.escaparHtml(r.materia_codigo)}</strong> - ${this.escaparHtml(r.materia_nombre)}</td>
        <td>${this.escaparHtml(r.mentor_nombre)}</td>
        <td class="nowrap">${this.escaparHtml(r.fecha)}<br><small class="text-muted">${horaIni} - ${horaFin}</small></td>
        <td>${this.formatearEspacio(r)}</td>
        <td><span class="badge badge-rol">${this.escaparHtml(r.tipo)}</span><br><small>${Number(r.participantes)} / ${Number(r.cupo_maximo)}</small></td>
        <td>${this.badgeEstado(r.estado)}</td>
        <td><div class="table-actions"></div></td>
      `;

      const acciones = tr.querySelector('.table-actions');
      if (puedeCancelar) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-danger btn-sm';
        btn.textContent = 'Cancelar';
        btn.addEventListener('click', () => onCancelar(r));
        acciones.appendChild(btn);
      } else {
        acciones.innerHTML = '<span class="text-muted">-</span>';
      }

      tbody.appendChild(tr);
    });
  },

  renderizarGrupalesDisponibles(reservas, onUnirse) {
    const tbody = document.getElementById('tabla-grupales-body');
    if (!tbody) return;

    if (!reservas || reservas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No hay tutorías grupales con cupos disponibles en este momento.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    reservas.forEach((r) => {
      const tr = document.createElement('tr');
      const horaIni = this.escaparHtml(String(r.hora_inicio).slice(0, 5));
      const horaFin = this.escaparHtml(String(r.hora_fin).slice(0, 5));
      const libres = Math.max(0, Number(r.cupo_maximo) - Number(r.participantes));

      tr.innerHTML = `
        <td><strong>${this.escaparHtml(r.materia_codigo)}</strong> - ${this.escaparHtml(r.materia_nombre)}</td>
        <td>${this.escaparHtml(r.mentor_nombre)}</td>
        <td>${this.escaparHtml(r.solicitante_nombre)}</td>
        <td class="nowrap">${this.escaparHtml(r.fecha)}<br><small class="text-muted">${horaIni} - ${horaFin}</small></td>
        <td>${this.formatearEspacio(r)}</td>
        <td><strong>${Number(r.participantes)} / ${Number(r.cupo_maximo)}</strong><br><small class="text-success">${libres} cupo(s) libre(s)</small></td>
        <td><div class="table-actions"></div></td>
      `;

      const acciones = tr.querySelector('.table-actions');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = 'Unirse';
      btn.addEventListener('click', () => onUnirse(r));
      acciones.appendChild(btn);

      tbody.appendChild(tr);
    });
  },

  renderizarReservasMentor(reservas) {
    const tbody = document.getElementById('tabla-mentor-reservas-body');
    if (!tbody) return;

    if (!reservas || reservas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Aún no tienes tutorías reservadas.</td></tr>';
      return;
    }

    tbody.innerHTML = reservas.map((r) => {
      const horaIni = this.escaparHtml(String(r.hora_inicio).slice(0, 5));
      const horaFin = this.escaparHtml(String(r.hora_fin).slice(0, 5));
      return `
        <tr>
          <td><strong>${this.escaparHtml(r.materia_codigo)}</strong> - ${this.escaparHtml(r.materia_nombre)}</td>
          <td>${this.escaparHtml(r.solicitante_nombre)}</td>
          <td class="nowrap">${this.escaparHtml(r.fecha)}<br><small class="text-muted">${horaIni} - ${horaFin}</small></td>
          <td>${this.formatearEspacio(r)}</td>
          <td><span class="badge badge-rol">${this.escaparHtml(r.tipo)}</span> (${Number(r.participantes)} / ${Number(r.cupo_maximo)})</td>
          <td>${this.badgeEstado(r.estado)}</td>
        </tr>
      `;
    }).join('');
  },
};

window.ReservaVista = ReservaVista;
