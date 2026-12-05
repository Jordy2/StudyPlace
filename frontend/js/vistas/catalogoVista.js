/** Vista de tablas y modales CRUD de materias y espacios (con sanitización de enlaces virtuales). */
const CatalogoVista = {
  configurarEventos({
    onNuevaMateria,
    onNuevoEspacio,
    onCambiarTipoEspacio,
    onGuardarMateria,
    onGuardarEspacio,
    onEditarMateria,
    onEliminarMateria,
    onEditarEspacio,
    onEliminarEspacio,
  } = {}) {
    window.Utilidades.configurarTabs();

    document.getElementById('btn-nueva-materia')?.addEventListener('click', () => onNuevaMateria?.());
    document.getElementById('btn-nuevo-espacio')?.addEventListener('click', () => onNuevoEspacio?.());
    document.getElementById('espacio-tipo')?.addEventListener('change', (e) => {
      onCambiarTipoEspacio?.(e.target.value);
    });

    document.getElementById('form-materia')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onGuardarMateria?.();
    });

    document.getElementById('form-espacio')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onGuardarEspacio?.();
    });

    window.TablaComponente.vincularAcciones('tabla-materias-body', {
      editar: (id) => onEditarMateria?.(Number(id)),
      eliminar: (id) => onEliminarMateria?.(Number(id)),
    });

    window.TablaComponente.vincularAcciones('tabla-espacios-body', {
      editar: (id) => onEditarEspacio?.(Number(id)),
      eliminar: (id) => onEliminarEspacio?.(Number(id)),
    });
  },

  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError);
  },

  obtenerDatosMateria() {
    return {
      id: document.getElementById('modal-materia-id')?.value || '',
      codigo: document.getElementById('materia-codigo')?.value.trim().toUpperCase() || '',
      nombre: document.getElementById('materia-nombre')?.value.trim() || '',
      descripcion: document.getElementById('materia-descripcion')?.value.trim() || '',
      estado: document.getElementById('materia-estado')?.value || 'activo',
    };
  },

  obtenerDatosEspacio() {
    const tipo = document.getElementById('espacio-tipo')?.value || 'fisico';
    return {
      id: document.getElementById('modal-espacio-id')?.value || '',
      nombre: document.getElementById('espacio-nombre')?.value.trim() || '',
      tipo,
      capacidad: tipo === 'fisico' ? document.getElementById('espacio-capacidad')?.value : null,
      ubicacion: tipo === 'fisico' ? document.getElementById('espacio-ubicacion')?.value.trim() : null,
      enlace_virtual: tipo === 'virtual' ? document.getElementById('espacio-enlace')?.value.trim() : null,
      estado: document.getElementById('espacio-estado')?.value || 'activo',
    };
  },

  setCargandoMateria(cargando) {
    const btn = document.querySelector('#form-materia button[type="submit"]');
    window.Utilidades.setBotonCargando(btn, cargando, 'Guardar', 'Guardando...');
  },

  setCargandoEspacio(cargando) {
    const btn = document.querySelector('#form-espacio button[type="submit"]');
    window.Utilidades.setBotonCargando(btn, cargando, 'Guardar', 'Guardando...');
  },

  renderizarMaterias(materias) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-materias-body',
      materias,
      5,
      'No hay materias registradas.',
      (m) => {
        const badgeClass = m.estado === 'activo' ? 'badge-activo' : 'badge-inactivo';
        return `
          <tr>
            <td><strong>${escaparHtml(m.codigo)}</strong></td>
            <td>${escaparHtml(m.nombre)}</td>
            <td class="text-muted">${escaparHtml(m.descripcion || '-')}</td>
            <td><span class="badge ${badgeClass}">${escaparHtml(m.estado)}</span></td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-accion="editar" data-id="${escaparHtml(m.id)}">Editar</button>
                <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${escaparHtml(m.id)}">Eliminar</button>
              </div>
            </td>
          </tr>
        `;
      }
    );
  },

  renderizarEspacios(espacios) {
    const { escaparHtml, formatearEnlaceSeguro } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-espacios-body',
      espacios,
      6,
      'No hay espacios registrados.',
      (e) => {
        const badgeTipo = e.tipo === 'fisico' ? 'badge-fisico' : 'badge-virtual';
        const badgeEstado = e.estado === 'activo' ? 'badge-activo' : 'badge-inactivo';

        let detalleHtml = '-';
        if (e.tipo === 'fisico') {
          detalleHtml = `Capacidad: <strong>${escaparHtml(e.capacidad ?? '-')} personas</strong>`;
        } else if (e.enlace_virtual) {
          detalleHtml = formatearEnlaceSeguro(e.enlace_virtual, 'Abrir Enlace Virtual ↗');
        }

        return `
          <tr>
            <td><strong>${escaparHtml(e.nombre)}</strong></td>
            <td><span class="badge ${badgeTipo}">${escaparHtml(e.tipo)}</span></td>
            <td>${detalleHtml}</td>
            <td class="text-muted">${escaparHtml(e.ubicacion || '-')}</td>
            <td><span class="badge ${badgeEstado}">${escaparHtml(e.estado)}</span></td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-accion="editar" data-id="${escaparHtml(e.id)}">Editar</button>
                <button type="button" class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${escaparHtml(e.id)}">Eliminar</button>
              </div>
            </td>
          </tr>
        `;
      }
    );
  },

  actualizarCamposTipoEspacio(tipo) {
    const campoFisico = document.getElementById('grupo-espacio-fisico');
    const campoVirtual = document.getElementById('grupo-espacio-virtual');
    const inputCapacidad = document.getElementById('espacio-capacidad');
    const inputEnlace = document.getElementById('espacio-enlace');
    const esFisico = tipo === 'fisico';

    if (campoFisico) campoFisico.hidden = !esFisico;
    if (campoVirtual) campoVirtual.hidden = esFisico;
    if (inputCapacidad) inputCapacidad.required = esFisico;
    if (inputEnlace) inputEnlace.required = !esFisico;
  },

  abrirModalMateria(materia = null) {
    document.getElementById('form-materia')?.reset();
    if (materia) {
      document.getElementById('modal-materia-id').value = materia.id;
      document.getElementById('materia-codigo').value = materia.codigo;
      document.getElementById('materia-nombre').value = materia.nombre;
      document.getElementById('materia-descripcion').value = materia.descripcion || '';
      document.getElementById('materia-estado').value = materia.estado;
      document.getElementById('modal-materia-titulo').textContent = 'Editar Materia';
    } else {
      document.getElementById('modal-materia-id').value = '';
      document.getElementById('modal-materia-titulo').textContent = 'Nueva Materia';
    }
    window.ModalComponente.abrir('modal-materia', 'materia-codigo');
  },

  abrirModalEspacio(espacio = null) {
    document.getElementById('form-espacio')?.reset();
    if (espacio) {
      document.getElementById('modal-espacio-id').value = espacio.id;
      document.getElementById('espacio-nombre').value = espacio.nombre;
      document.getElementById('espacio-tipo').value = espacio.tipo;
      document.getElementById('espacio-capacidad').value = espacio.capacidad || '';
      document.getElementById('espacio-ubicacion').value = espacio.ubicacion || '';
      document.getElementById('espacio-enlace').value = espacio.enlace_virtual || '';
      document.getElementById('espacio-estado').value = espacio.estado;
      document.getElementById('modal-espacio-titulo').textContent = 'Editar Espacio';
      this.actualizarCamposTipoEspacio(espacio.tipo);
    } else {
      document.getElementById('modal-espacio-id').value = '';
      document.getElementById('modal-espacio-titulo').textContent = 'Nuevo Espacio';
      this.actualizarCamposTipoEspacio('fisico');
    }
    window.ModalComponente.abrir('modal-espacio', 'espacio-nombre');
  },

  abrirModalEliminar(tipo, nombre, onConfirmar) {
    const etiqueta = tipo === 'materia' ? 'la materia' : 'el espacio';
    window.ModalComponente.confirmar({
      modalId: 'modal-confirmar-eliminar',
      mensajeId: 'confirmar-eliminar-mensaje',
      btnConfirmarId: 'btn-confirmar-eliminar',
      titulo: 'Confirmar Acción Destructiva',
      mensaje: `¿Estás seguro de que deseas dar de baja o eliminar ${etiqueta} "${nombre}"?`,
      textoConfirmar: 'Confirmar',
      variante: 'danger',
      onConfirmar,
    });
  },

  cerrarModal(modalId) {
    window.ModalComponente.cerrar(modalId);
  },
};

window.CatalogoVista = CatalogoVista;
