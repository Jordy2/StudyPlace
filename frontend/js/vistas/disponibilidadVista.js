/** Vista de listado de franjas horarias y modales de edición/confirmación del mentor. */
const DisponibilidadVista = {
  mostrarAlerta(texto, error = false) {
    window.Utilidades.mostrarAlerta('alerta-global', texto, error);
  },

  mostrarErrorModal(texto) {
    window.Utilidades.mostrarAlerta('alerta-editar-disponibilidad', texto, true, { duracionMs: 0 });
  },

  renderizarLista(franjas) {
    const body = document.getElementById('tabla-disponibilidad');
    if (!body) return;

    if (!franjas || !franjas.length) {
      body.innerHTML = '<p class="availability-empty">Aún no has agregado franjas horarias.</p>';
      return;
    }

    const { escaparHtml, capitalizar } = window.Utilidades;
    body.innerHTML = franjas.map((d) => `<article class="availability-item">
      <p><strong>${escaparHtml(capitalizar(d.dia_semana))}:</strong> ${escaparHtml(d.hora_inicio)} - ${escaparHtml(d.hora_fin)}</p>
      <div class="availability-actions">
        <button class="btn btn-secondary btn-sm" data-accion="editar" data-id="${escaparHtml(d.id)}" type="button">Editar</button>
        <button class="btn btn-danger btn-sm" data-accion="eliminar" data-id="${escaparHtml(d.id)}" type="button">Eliminar</button>
      </div>
    </article>`).join('');
  },

  abrirModalEdicion(franja) {
    if (!franja) return;
    document.getElementById('editar-disponibilidad-id').value = franja.id;
    document.getElementById('editar-disponibilidad-dia').value = franja.dia_semana;
    document.getElementById('editar-disponibilidad-inicio').value = franja.hora_inicio;
    document.getElementById('editar-disponibilidad-fin').value = franja.hora_fin;
    window.Utilidades.limpiarAlerta('alerta-editar-disponibilidad');
    window.Utilidades.Modal.abrir('modal-editar-disponibilidad', 'editar-disponibilidad-dia');
  },

  cerrarModalEdicion(restaurarFoco = true) {
    document.getElementById('form-editar-disponibilidad')?.reset();
    window.Utilidades.Modal.cerrar('modal-editar-disponibilidad', restaurarFoco);
  },

  abrirModalConfirmarEliminar(franja) {
    const msg = document.getElementById('confirmar-eliminar-disp-mensaje');
    if (msg && franja) {
      msg.textContent = `¿Deseas eliminar la franja de ${window.Utilidades.capitalizar(franja.dia_semana)} (${franja.hora_inicio} - ${franja.hora_fin})?`;
    }
    window.Utilidades.Modal.abrir('modal-confirmar-eliminar-disponibilidad', 'btn-confirmar-eliminar-disp');
  },

  cerrarModalConfirmarEliminar() {
    window.Utilidades.Modal.cerrar('modal-confirmar-eliminar-disponibilidad');
  },
};

window.DisponibilidadVista = DisponibilidadVista;
