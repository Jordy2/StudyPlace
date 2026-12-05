/** Vista de resultados de búsqueda de mentores, contador y estado aria-busy. */
const BusquedaVista = {
  llenarMaterias(materias) {
    const select = document.getElementById('buscar-materia');
    if (!select) return;

    select.innerHTML = '<option value="">-- Todas las materias --</option>';
    (materias || []).forEach((m) => {
      const opt = document.createElement('option');
      opt.value = String(m.id);
      opt.textContent = `${m.codigo} - ${m.nombre}`;
      select.appendChild(opt);
    });
  },

  setCargando(cargando) {
    const contenedor = document.getElementById('resultados-busqueda');
    if (contenedor) {
      contenedor.setAttribute('aria-busy', cargando ? 'true' : 'false');
    }
  },

  actualizarContador(cantidad) {
    const contador = document.getElementById('contador-resultados');
    if (!contador) return;
    contador.textContent = cantidad === 1
      ? '1 mentor disponible'
      : `${cantidad} mentores disponibles`;
  },

  renderizarResultados(mentores, { esEstudiante = false, materiaSeleccionada = '' } = {}) {
    const contenedor = document.getElementById('resultados-busqueda');
    if (!contenedor) return;

    this.actualizarContador(mentores.length);

    if (!mentores.length) {
      contenedor.innerHTML = '<p class="search-message">No se encontraron mentores con esos filtros.</p>';
      return;
    }

    const { escaparHtml, capitalizar } = window.Utilidades;

    contenedor.innerHTML = mentores.map((m) => {
      const materias = (m.materias || []).map((materia) =>
        `<span class="mentor-tag mentor-tag-materia">${escaparHtml(materia.codigo)} - ${escaparHtml(materia.nombre)}</span>`
      ).join('');

      const horarios = (m.horarios || []).map((h) =>
        `<span class="mentor-tag mentor-tag-horario">${escaparHtml(capitalizar(h.dia_semana))}: ${escaparHtml(h.hora_inicio)} - ${escaparHtml(h.hora_fin)}</span>`
      ).join('');

      const params = new URLSearchParams({ mentor_id: String(m.id) });
      if (materiaSeleccionada) {
        params.set('materia_id', materiaSeleccionada);
      } else if (m.materias?.length === 1) {
        params.set('materia_id', String(m.materias[0].id));
      }
      if (m.horarios?.length === 1) {
        params.set('disponibilidad_id', String(m.horarios[0].id));
      }

      const botonReservar = esEstudiante
        ? `<div class="mentor-card-actions">
             <a class="btn btn-primary btn-sm" href="reservas.html?${params.toString()}">Reservar tutoría</a>
           </div>`
        : '';

      return `
        <article class="mentor-card">
          <h3>${escaparHtml(m.nombre)}</h3>
          <p class="mentor-description">${m.semestre ? `Semestre ${escaparHtml(m.semestre)}` : 'Mentor académico'}</p>
          <h4>Materias que domina (M2):</h4>
          <div class="mentor-tags">${materias}</div>
          <h4>Disponibilidad (M4):</h4>
          <div class="mentor-tags">${horarios}</div>
          ${botonReservar}
        </article>`;
    }).join('');
  },

  mostrarError(mensaje) {
    window.Utilidades.mostrarAlerta('alerta-busqueda', mensaje, true, { duracionMs: 0 });
  },

  limpiarError() {
    window.Utilidades.limpiarAlerta('alerta-busqueda');
  },
};

window.BusquedaVista = BusquedaVista;
