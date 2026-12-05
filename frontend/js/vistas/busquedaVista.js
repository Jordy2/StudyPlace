/** Vista de resultados de búsqueda de mentores, contador y estado aria-busy. */
const BusquedaVista = {
  configurarEventos({ onBuscar, onLimpiar } = {}) {
    document.getElementById('buscar-materia')?.addEventListener('change', () => onBuscar?.());
    document.getElementById('buscar-dia')?.addEventListener('change', () => onBuscar?.());
    document.getElementById('btn-limpiar-filtros')?.addEventListener('click', () => onLimpiar?.());
  },

  obtenerFiltros() {
    return {
      materia: document.getElementById('buscar-materia')?.value || '',
      dia: document.getElementById('buscar-dia')?.value || '',
    };
  },

  limpiarFiltrosUI() {
    const selectMateria = document.getElementById('buscar-materia');
    const selectDia = document.getElementById('buscar-dia');
    if (selectMateria) selectMateria.value = '';
    if (selectDia) selectDia.value = '';
  },

  llenarMaterias(materias) {
    window.Utilidades.llenarSelect('buscar-materia', materias, {
      placeholder: '-- Todas las materias --',
      mapear: (m) => ({ value: m.id, label: `${m.codigo} - ${m.nombre}` }),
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

  renderizarResultados(mentores, { esEstudiante = false, obtenerUrlReserva = null } = {}) {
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

      const urlReserva = esEstudiante && typeof obtenerUrlReserva === 'function'
        ? obtenerUrlReserva(m)
        : '';

      const botonReservar = urlReserva
        ? `<div class="mentor-card-actions">
             <a class="btn btn-primary btn-sm" href="${escaparHtml(urlReserva)}">Reservar tutoría</a>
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
