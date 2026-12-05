/**
 * Controlador de la pantalla logros.html: carga nivel, historial de XP y reglas (RF20).
 */
const GamificacionControlador = {
  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol(['estudiante', 'mentor', 'administrador'])) return;

    window.Utilidades.configurarTabs();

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
};

window.GamificacionControlador = GamificacionControlador;

document.addEventListener('DOMContentLoaded', () => {
  GamificacionControlador.inicializar();
});
