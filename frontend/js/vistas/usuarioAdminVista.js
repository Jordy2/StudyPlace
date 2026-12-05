/** Vista administrativa de tabla de usuarios, modal de confirmación y tabla de auditoría. */
const UsuarioAdminVista = {
  ETIQUETAS_ACCION: {
    suspender_usuario: 'Suspender usuario',
    reactivar_usuario: 'Reactivar usuario',
    cambiar_rol: 'Cambiar rol',
  },

  esVistaUsuarios() {
    return Boolean(document.getElementById('tabla-usuarios-body'));
  },

  esVistaAuditoria() {
    return Boolean(document.getElementById('tabla-auditoria-body'));
  },

  configurarEventosUsuarios({ onFiltrar, onAccionUsuario } = {}) {
    document.getElementById('form-filtros')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onFiltrar?.();
    });

    window.TablaComponente.vincularAcciones('tabla-usuarios-body', {
      suspender: (id) => onAccionUsuario?.('suspender', Number(id)),
      reactivar: (id) => onAccionUsuario?.('reactivar', Number(id)),
      cambiar_rol: (id) => onAccionUsuario?.('cambiar_rol', Number(id)),
    });
  },

  obtenerFiltros() {
    return {
      q: document.getElementById('filtro-q')?.value.trim() || '',
      rol: document.getElementById('filtro-rol')?.value || '',
      estado: document.getElementById('filtro-estado')?.value || '',
    };
  },

  obtenerNuevoRol() {
    return document.getElementById('nuevo-rol')?.value || '';
  },

  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError);
  },

  abrirConfirmacionAccion(accion, usuario, onConfirmar) {
    const grupoRol = document.getElementById('grupo-nuevo-rol');
    const selectRol = document.getElementById('nuevo-rol');
    const nombre = `${usuario.nombre} (${usuario.correo})`;

    let mensaje = '';
    let textoConfirmar = 'Confirmar';
    let variante = 'danger';

    if (accion === 'suspender') {
      mensaje = `¿Seguro que deseas suspender a ${nombre}? No podrá iniciar sesión hasta que lo reactives.`;
      textoConfirmar = 'Suspender';
      if (grupoRol) grupoRol.hidden = true;
    } else if (accion === 'reactivar') {
      mensaje = `¿Seguro que deseas reactivar a ${nombre}?`;
      textoConfirmar = 'Reactivar';
      variante = 'primary';
      if (grupoRol) grupoRol.hidden = true;
    } else {
      mensaje = `Selecciona el nuevo rol para ${nombre}. Su sesión se cerrará para aplicar el cambio.`;
      textoConfirmar = 'Cambiar rol';
      variante = 'primary';
      if (selectRol) selectRol.value = usuario.rol === 'mentor' ? 'estudiante' : 'mentor';
      if (grupoRol) grupoRol.hidden = false;
    }

    window.ModalComponente.confirmar({
      modalId: 'modal-confirmar-accion',
      mensajeId: 'confirmar-accion-mensaje',
      btnConfirmarId: 'btn-confirmar-accion',
      titulo: 'Confirmar Acción Administrativa',
      mensaje,
      textoConfirmar,
      variante,
      onConfirmar,
    });

    if (accion === 'cambiar_rol') {
      document.getElementById('nuevo-rol')?.focus();
    }
  },

  cerrarConfirmacion() {
    window.ModalComponente.cerrar('modal-confirmar-accion');
  },

  renderizarUsuarios(usuarios, puedeGestionarUsuario) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-usuarios-body',
      usuarios,
      6,
      'No se encontraron usuarios.',
      (u) => {
        const badgeEstado = u.estado === 'activo' ? 'badge-activo' : 'badge-inactivo';
        const gestionable = typeof puedeGestionarUsuario === 'function' ? puedeGestionarUsuario(u) : false;

        const botonEstado = u.estado === 'suspendido'
          ? `<button type="button" class="btn btn-primary btn-sm" data-accion="reactivar" data-id="${escaparHtml(u.id)}">Reactivar</button>`
          : `<button type="button" class="btn btn-danger btn-sm" data-accion="suspender" data-id="${escaparHtml(u.id)}">Suspender</button>`;

        const accionesHtml = gestionable
          ? `${botonEstado}
             <button type="button" class="btn btn-secondary btn-sm" data-accion="cambiar_rol" data-id="${escaparHtml(u.id)}">Cambiar rol</button>`
          : '<span class="text-muted">-</span>';

        return `
          <tr>
            <td><strong>${escaparHtml(u.nombre)}</strong></td>
            <td class="text-muted">${escaparHtml(u.correo)}</td>
            <td><span class="badge badge-rol">${escaparHtml(u.rol)}</span></td>
            <td>${escaparHtml(u.semestre ?? '-')}</td>
            <td><span class="badge ${badgeEstado}">${escaparHtml(u.estado)}</span></td>
            <td><div class="table-actions">${accionesHtml}</div></td>
          </tr>
        `;
      }
    );
  },

  renderizarAuditoria(registros) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-auditoria-body',
      registros,
      5,
      'Aún no hay acciones registradas.',
      (r) => {
        const accion = this.ETIQUETAS_ACCION[r.accion] || r.accion;
        const afectado = r.afectado_nombre
          ? escaparHtml(r.afectado_nombre)
          : '<span class="text-muted">-</span>';

        return `
          <tr>
            <td class="nowrap">${escaparHtml(r.created_at)}</td>
            <td>${escaparHtml(r.admin_nombre)}</td>
            <td><span class="badge badge-rol">${escaparHtml(accion)}</span></td>
            <td>${afectado}</td>
            <td class="text-muted">${escaparHtml(r.detalle || '-')}</td>
          </tr>
        `;
      }
    );
  },
};

window.UsuarioAdminVista = UsuarioAdminVista;
