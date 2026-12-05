/**
 * Controlador administrativo para usuarios.html y auditoria.html (RF17, RF19).
 */
const UsuarioAdminControlador = {
  usuarios: [],

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol('administrador')) return;

    if (window.UsuarioAdminVista.esVistaUsuarios()) {
      window.UsuarioAdminVista.configurarEventosUsuarios({
        onFiltrar: () => this.cargarUsuarios(),
        onAccionUsuario: (accion, id) => {
          const usuario = this.usuarios.find((u) => Number(u.id) === id);
          if (usuario) this.pedirConfirmacion(accion, usuario);
        },
      });
      await this.cargarUsuarios();
    }

    if (window.UsuarioAdminVista.esVistaAuditoria()) {
      await this.cargarAuditoria();
    }
  },

  puedeGestionarUsuario(usuario, adminId) {
    const esProtegido = usuario.rol === 'administrador' || Number(usuario.id) === Number(adminId);
    const estaEliminado = usuario.estado === 'eliminado';
    return !esProtegido && !estaEliminado;
  },

  async cargarUsuarios() {
    const filtros = window.UsuarioAdminVista.obtenerFiltros();

    try {
      this.usuarios = await window.UsuarioAdminModelo.listarUsuarios(filtros);
      const admin = window.Layout.obtenerUsuario();

      window.UsuarioAdminVista.renderizarUsuarios(
        this.usuarios,
        (u) => this.puedeGestionarUsuario(u, admin?.id)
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
    window.UsuarioAdminVista.abrirConfirmacionAccion(
      accion,
      usuario,
      () => this.confirmarAccion(accion, usuario)
    );
  },

  async confirmarAccion(accion, usuario) {
    const extra = accion === 'cambiar_rol'
      ? { rol: window.UsuarioAdminVista.obtenerNuevoRol() }
      : {};

    try {
      const res = await window.UsuarioAdminModelo.ejecutarAccion(usuario.id, accion, extra);
      window.UsuarioAdminVista.cerrarConfirmacion();
      window.UsuarioAdminVista.mostrarAlerta(res?.mensaje || 'Acción realizada correctamente.');
      await this.cargarUsuarios();
    } catch (e) {
      window.UsuarioAdminVista.cerrarConfirmacion();
      window.UsuarioAdminVista.mostrarAlerta(e.message, true);
    }
  },
};

window.UsuarioAdminControlador = UsuarioAdminControlador;

document.addEventListener('DOMContentLoaded', () => {
  UsuarioAdminControlador.inicializar();
});
