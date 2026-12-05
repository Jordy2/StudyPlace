/** Modelo cliente para consultar nivel, historial de XP y reglas activas. */
const GamificacionModelo = {
  async obtenerResumenLogros() {
    const res = await window.API.fetch('gamificacion/logros.php');
    return res?.datos || null;
  },
};

window.GamificacionModelo = GamificacionModelo;
