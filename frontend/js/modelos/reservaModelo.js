/** Modelo cliente para reservas, tutorías grupales, cancelación de participación y gestión de solicitudes del mentor (M7). */
const ReservaModelo = {
  async listarMentores() {
    const res = await window.API.fetch('busqueda/mentores.php');
    return res?.datos || [];
  },

  async listarEspacios() {
    const res = await window.API.fetch('catalogos/espacios.php');
    return res?.datos || [];
  },

  async listarMisReservas() {
    const res = await window.API.fetch('reservas/reservas.php');
    return res?.datos || [];
  },

  async listarGrupalesDisponibles() {
    const res = await window.API.fetch('reservas/reservas.php?disponibles=1');
    return res?.datos || [];
  },

  async crearReserva(datos) {
    return await window.API.fetch('reservas/reservas.php', {
      method: 'POST',
      body: datos,
    });
  },

  async unirseReserva(reservaId) {
    return await window.API.fetch(`reservas/reservas.php?accion=unirse&id=${encodeURIComponent(reservaId)}`, {
      method: 'POST',
      body: { accion: 'unirse', reserva_id: reservaId },
    });
  },

  async cancelarParticipacion(reservaId) {
    return await window.API.fetch(`reservas/reservas.php?id=${encodeURIComponent(reservaId)}`, {
      method: 'DELETE',
    });
  },

  async listarSolicitudes(estado = 'pendiente') {
    const res = await window.API.fetch(`reservas/solicitudes.php?estado=${encodeURIComponent(estado)}`);
    return res?.datos || [];
  },

  async aceptarSolicitud(reservaId) {
    return await window.API.fetch(`reservas/solicitudes.php?accion=aceptar&id=${encodeURIComponent(reservaId)}`, {
      method: 'POST',
      body: { accion: 'aceptar', reserva_id: reservaId },
    });
  },

  async rechazarSolicitud(reservaId) {
    return await window.API.fetch(`reservas/solicitudes.php?accion=rechazar&id=${encodeURIComponent(reservaId)}`, {
      method: 'POST',
      body: { accion: 'rechazar', reserva_id: reservaId },
    });
  },
};

window.ReservaModelo = ReservaModelo;
