const GamificacionControlador = {
  async inicializar() {
    if (!window.Layout?.obtenerUsuario()) {
      setTimeout(() => this.arrancar(), 250);
      return;
    }

    await this.arrancar();
  },

  async arrancar() {
    if (!window.Layout?.requerirRol(['estudiante', 'mentor', 'administrador'])) return;

    this.configurarTabs();

    try {
      const resumen = await window.GamificacionModelo.obtenerResumenLogros();
      if (!resumen) return;

      window.GamificacionVista.renderizarResumenNivel(resumen.nivel);
      window.GamificacionVista.renderizarReglas(resumen.reglas || []);
      window.GamificacionVista.renderizarHistorial(resumen.historial || []);
    } catch (e) {
      window.GamificacionVista.mostrarAlerta(`Error al cargar tus logros: ${e.message}`, true);
    }
  },

  configurarTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.target)?.classList.add('active');
      });
    });
  },
};

window.GamificacionControlador = GamificacionControlador;

document.addEventListener('DOMContentLoaded', () => {
  GamificacionControlador.inicializar();
});
