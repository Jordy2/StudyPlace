const GamificacionModelo = {
  async obtenerResumenLogros() {
    const res = await window.API.fetch('gamificacion/logros.php');
    return res?.datos || null;
  },
};

window.GamificacionModelo = GamificacionModelo;
