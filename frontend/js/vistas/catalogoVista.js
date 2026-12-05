/** Vista de tablas y modales CRUD de materias y espacios (con sanitización de enlaces virtuales). */
const CatalogoVista = {
  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError);
  },

  renderizarMaterias(materias, onEditar, onEliminar) {
    const tbody = document.getElementById('tabla-materias-body');
    if (!tbody) return;

    if (!materias || materias.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">No hay materias registradas.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    materias.forEach((m) => {
      const tr = document.createElement('tr');
      const badgeClass = m.estado === 'activo' ? 'badge-activo' : 'badge-inactivo';

      tr.innerHTML = `
        <td><strong>${this.escaparHtml(m.codigo)}</strong></td>
        <td>${this.escaparHtml(m.nombre)}</td>
        <td class="text-muted">${this.escaparHtml(m.descripcion || '-')}</td>
        <td><span class="badge ${badgeClass}">${this.escaparHtml(m.estado)}</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-secondary btn-sm btn-editar-materia" data-id="${this.escaparHtml(m.id)}">Editar</button>
            <button type="button" class="btn btn-danger btn-sm btn-eliminar-materia" data-id="${this.escaparHtml(m.id)}">Eliminar</button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-editar-materia').addEventListener('click', () => onEditar(m));
      tr.querySelector('.btn-eliminar-materia').addEventListener('click', () => onEliminar(m));
      tbody.appendChild(tr);
    });
  },

  renderizarEspacios(espacios, onEditar, onEliminar) {
    const tbody = document.getElementById('tabla-espacios-body');
    if (!tbody) return;

    if (!espacios || espacios.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">No hay espacios registrados.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    espacios.forEach((e) => {
      const badgeTipo = e.tipo === 'fisico' ? 'badge-fisico' : 'badge-virtual';
      const badgeEstado = e.estado === 'activo' ? 'badge-activo' : 'badge-inactivo';

      let detalleHtml = '-';
      if (e.tipo === 'fisico') {
        detalleHtml = `Capacidad: <strong>${this.escaparHtml(e.capacidad ?? '-')} personas</strong>`;
      } else if (e.enlace_virtual) {
        const urlSegura = this.esUrlWebSegura(e.enlace_virtual);
        detalleHtml = urlSegura
          ? `<a href="${this.escaparHtml(urlSegura)}" target="_blank" rel="noopener noreferrer">Abrir Enlace Virtual &nearr;</a>`
          : `<span>${this.escaparHtml(e.enlace_virtual)}</span>`;
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${this.escaparHtml(e.nombre)}</strong></td>
        <td><span class="badge ${badgeTipo}">${this.escaparHtml(e.tipo)}</span></td>
        <td>${detalleHtml}</td>
        <td class="text-muted">${this.escaparHtml(e.ubicacion || '-')}</td>
        <td><span class="badge ${badgeEstado}">${this.escaparHtml(e.estado)}</span></td>
        <td>
          <div class="table-actions">
            <button type="button" class="btn btn-secondary btn-sm btn-editar-espacio" data-id="${this.escaparHtml(e.id)}">Editar</button>
            <button type="button" class="btn btn-danger btn-sm btn-eliminar-espacio" data-id="${this.escaparHtml(e.id)}">Eliminar</button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-editar-espacio').addEventListener('click', () => onEditar(e));
      tr.querySelector('.btn-eliminar-espacio').addEventListener('click', () => onEliminar(e));
      tbody.appendChild(tr);
    });
  },

  actualizarCamposTipoEspacio(tipo) {
    const campoFisico = document.getElementById('grupo-espacio-fisico');
    const campoVirtual = document.getElementById('grupo-espacio-virtual');
    const inputCapacidad = document.getElementById('espacio-capacidad');
    const inputEnlace = document.getElementById('espacio-enlace');

    if (tipo === 'fisico') {
      if (campoFisico) campoFisico.style.display = 'block';
      if (campoVirtual) campoVirtual.style.display = 'none';
      if (inputCapacidad) inputCapacidad.required = true;
      if (inputEnlace) inputEnlace.required = false;
    } else {
      if (campoFisico) campoFisico.style.display = 'none';
      if (campoVirtual) campoVirtual.style.display = 'block';
      if (inputCapacidad) inputCapacidad.required = false;
      if (inputEnlace) inputEnlace.required = true;
    }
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
    this.abrirModal('modal-materia', 'materia-codigo');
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
    this.abrirModal('modal-espacio', 'espacio-nombre');
  },

  abrirModalEliminar(tipo, nombre) {
    const desc = document.getElementById('confirmar-eliminar-mensaje');
    if (desc) {
      desc.textContent = `¿Estás seguro de que deseas dar de baja o eliminar ${tipo === 'materia' ? 'la materia' : 'el espacio'} "${nombre}"?`;
    }
    this.abrirModal('modal-confirmar-eliminar', 'btn-confirmar-eliminar');
  },

  abrirModal(modalId, focoInicialId = null) {
    window.Utilidades.Modal.abrir(modalId, focoInicialId);
  },

  cerrarModal(modalId) {
    window.Utilidades.Modal.cerrar(modalId);
  },

  esUrlWebSegura(url) {
    return window.Utilidades.esUrlWebSegura(url);
  },

  escaparHtml(texto) {
    return window.Utilidades.escaparHtml(texto);
  },
};

window.CatalogoVista = CatalogoVista;
