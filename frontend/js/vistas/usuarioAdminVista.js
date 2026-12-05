/** Vista administrativa de tabla de usuarios, modal de confirmación y tabla de auditoría. */
const UsuarioAdminVista = {
  ETIQUETAS_ACCION: {
    suspender_usuario: 'Suspender usuario',
    reactivar_usuario: 'Reactivar usuario',
    cambiar_rol: 'Cambiar rol',
  },

  escaparHtml(texto) {
    return window.Utilidades.escaparHtml(texto);
  },

  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError);
  },

  abrirModal(modalId, focoInicialId = null) {
    window.Utilidades.Modal.abrir(modalId, focoInicialId);
  },

  cerrarModal(modalId) {
    window.Utilidades.Modal.cerrar(modalId);
  },

  abrirConfirmacionAccion(accion, usuario) {
    const mensaje = document.getElementById('confirmar-accion-mensaje');
    const grupoRol = document.getElementById('grupo-nuevo-rol');
    const selectRol = document.getElementById('nuevo-rol');
    const boton = document.getElementById('btn-confirmar-accion');
    const nombre = `${usuario.nombre} (${usuario.correo})`;

    grupoRol.style.display = 'none';
    boton.className = 'btn btn-danger';

    if (accion === 'suspender') {
      mensaje.textContent = `¿Seguro que deseas suspender a ${nombre}? No podrá iniciar sesión hasta que lo reactives.`;
      boton.textContent = 'Suspender';
    } else if (accion === 'reactivar') {
      mensaje.textContent = `¿Seguro que deseas reactivar a ${nombre}?`;
      boton.textContent = 'Reactivar';
      boton.className = 'btn btn-primary';
    } else {
      mensaje.textContent = `Selecciona el nuevo rol para ${nombre}. Su sesión se cerrará para aplicar el cambio.`;
      boton.textContent = 'Cambiar rol';
      boton.className = 'btn btn-primary';
      selectRol.value = usuario.rol === 'mentor' ? 'estudiante' : 'mentor';
      grupoRol.style.display = 'block';
    }

    this.abrirModal('modal-confirmar-accion', accion === 'cambiar_rol' ? 'nuevo-rol' : 'btn-confirmar-accion');
  },

  renderizarUsuarios(usuarios, adminId, onSuspender, onReactivar, onCambiarRol) {
    const tbody = document.getElementById('tabla-usuarios-body');
    if (!tbody) return;

    if (!usuarios || usuarios.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">No se encontraron usuarios.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    usuarios.forEach((u) => {
      const id = Number(u.id);
      const badgeEstado = u.estado === 'activo' ? 'badge-activo' : 'badge-inactivo';
      const protegido = u.rol === 'administrador' || id === Number(adminId);
      const eliminado = u.estado === 'eliminado';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${this.escaparHtml(u.nombre)}</strong></td>
        <td class="text-muted">${this.escaparHtml(u.correo)}</td>
        <td><span class="badge badge-rol">${this.escaparHtml(u.rol)}</span></td>
        <td>${this.escaparHtml(u.semestre ?? '-')}</td>
        <td><span class="badge ${badgeEstado}">${this.escaparHtml(u.estado)}</span></td>
        <td><div class="table-actions"></div></td>
      `;

      const acciones = tr.querySelector('.table-actions');

      if (protegido || eliminado) {
        acciones.innerHTML = '<span class="text-muted">-</span>';
      } else {
        const btnEstado = document.createElement('button');
        btnEstado.type = 'button';

        if (u.estado === 'suspendido') {
          btnEstado.className = 'btn btn-primary btn-sm';
          btnEstado.textContent = 'Reactivar';
          btnEstado.addEventListener('click', () => onReactivar(u));
        } else {
          btnEstado.className = 'btn btn-danger btn-sm';
          btnEstado.textContent = 'Suspender';
          btnEstado.addEventListener('click', () => onSuspender(u));
        }

        const btnRol = document.createElement('button');
        btnRol.type = 'button';
        btnRol.className = 'btn btn-secondary btn-sm';
        btnRol.textContent = 'Cambiar rol';
        btnRol.addEventListener('click', () => onCambiarRol(u));

        acciones.appendChild(btnEstado);
        acciones.appendChild(btnRol);
      }

      tbody.appendChild(tr);
    });
  },

  renderizarAuditoria(registros) {
    const tbody = document.getElementById('tabla-auditoria-body');
    if (!tbody) return;

    if (!registros || registros.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-cell">Aún no hay acciones registradas.</td></tr>';
      return;
    }

    tbody.innerHTML = '';
    registros.forEach((r) => {
      const accion = this.ETIQUETAS_ACCION[r.accion] || r.accion;
      const afectado = r.afectado_nombre
        ? this.escaparHtml(r.afectado_nombre)
        : '<span class="text-muted">-</span>';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="nowrap">${this.escaparHtml(r.created_at)}</td>
        <td>${this.escaparHtml(r.admin_nombre)}</td>
        <td><span class="badge badge-rol">${this.escaparHtml(accion)}</span></td>
        <td>${afectado}</td>
        <td class="text-muted">${this.escaparHtml(r.detalle || '-')}</td>
      `;
      tbody.appendChild(tr);
    });
  },
};

window.UsuarioAdminVista = UsuarioAdminVista;
