/**
 * Controlador administrativo para usuarios.html y auditoria.html (RF17, RF19).
 */
const UsuarioAdminControlador = {
  accionPendiente: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol('administrador')) return;

    if (document.getElementById('tabla-usuarios-body')) {
      this.configurarEventosUsuarios();
      await this.cargarUsuarios();
    }

    if (document.getElementById('tabla-auditoria-body')) {
      await this.cargarAuditoria();
    }
  },

  configurarEventosUsuarios() {
    document.getElementById('form-filtros')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.cargarUsuarios();
    });

    document.querySelectorAll('.modal-close, .btn-modal-cancelar').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.UsuarioAdminVista.cerrarModal('modal-confirmar-accion');
        this.accionPendiente = null;
      });
    });

    document.getElementById('btn-confirmar-accion')?.addEventListener('click', () => this.confirmarAccion());
  },

  async cargarUsuarios() {
    const filtros = {
      q: document.getElementById('filtro-q')?.value.trim() || '',
      rol: document.getElementById('filtro-rol')?.value || '',
      estado: document.getElementById('filtro-estado')?.value || '',
    };

    try {
      const usuarios = await window.UsuarioAdminModelo.listarUsuarios(filtros);
      const admin = window.Layout.obtenerUsuario();

      window.UsuarioAdminVista.renderizarUsuarios(
        usuarios,
        admin?.id,
        (u) => this.pedirConfirmacion('suspender', u),
        (u) => this.pedirConfirmacion('reactivar', u),
        (u) => this.pedirConfirmacion('cambiar_rol', u)
      );
    } catch (e) {
      window.UsuarioAdminVista.mostrarAlerta(`Error al cargar usuarios: ${e.message}`, true);
    }
  },

  async cargarAuditoria() {
    try {
      const registros = await window.UsuarioAdminModelo.listarAuditoria(100);
      window.UsuarioAdminVista.renderizarAuditoria(registros);
    } catch (e) {
      window.UsuarioAdminVista.mostrarAlerta(`Error al cargar la auditoría: ${e.message}`, true);
    }
  },

  pedirConfirmacion(accion, usuario) {
    this.accionPendiente = { accion, usuario };
    window.UsuarioAdminVista.abrirConfirmacionAccion(accion, usuario);
  },

  async confirmarAccion() {
    if (!this.accionPendiente) return;

    const { accion, usuario } = this.accionPendiente;
    const extra = accion === 'cambiar_rol'
      ? { rol: document.getElementById('nuevo-rol').value }
      : {};

    const boton = document.getElementById('btn-confirmar-accion');
    boton.disabled = true;

    try {
      const res = await window.UsuarioAdminModelo.ejecutarAccion(usuario.id, accion, extra);
      window.UsuarioAdminVista.cerrarModal('modal-confirmar-accion');
      window.UsuarioAdminVista.mostrarAlerta(res?.mensaje || 'Acción realizada correctamente.');
      this.accionPendiente = null;
      await this.cargarUsuarios();
    } catch (e) {
      window.UsuarioAdminVista.cerrarModal('modal-confirmar-accion');
      window.UsuarioAdminVista.mostrarAlerta(e.message, true);
    } finally {
      boton.disabled = false;
    }
  },
};

window.UsuarioAdminControlador = UsuarioAdminControlador;

document.addEventListener('DOMContentLoaded', () => {
  UsuarioAdminControlador.inicializar();
});
