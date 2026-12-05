/** Modelo cliente para consulta de materias activas y búsqueda filtrada de mentores. */
const BusquedaModelo = {
  async listarMaterias() {
    const res = await window.API.fetch('catalogos/materias.php');
    return res?.datos || [];
  },

  async buscarMentores(materiaId = '', dia = '') {
    const params = new URLSearchParams();
    if (materiaId) params.set('materia_id', materiaId);
    if (dia) params.set('dia', dia);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await window.API.fetch(`busqueda/mentores.php${query}`);
    return res?.datos || [];
  },
};

window.BusquedaModelo = BusquedaModelo;
