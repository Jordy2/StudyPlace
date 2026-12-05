/** Modelo cliente para la gestión de franjas horarias del mentor. */
const DisponibilidadModelo = {
  async listar() {
    const res = await window.API.fetch('disponibilidad/disponibilidad.php');
    return res?.datos || [];
  },

  async crear(datos) {
    return await window.API.fetch('disponibilidad/disponibilidad.php', {
      method: 'POST',
      body: datos,
    });
  },

  async actualizar(id, datos) {
    return await window.API.fetch(`disponibilidad/disponibilidad.php?id=${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: datos,
    });
  },

  async eliminar(id) {
    return await window.API.fetch(`disponibilidad/disponibilidad.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

window.DisponibilidadModelo = DisponibilidadModelo;
