/** Vista de listado de franjas horarias y modales de edición/confirmación del mentor. */
const DisponibilidadVista = {
  configurarEventos({ onCrear, onActualizar, onEditar, onEliminar } = {}) {
    document.getElementById('form-disponibilidad')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onCrear?.();
    });

    document.getElementById('form-editar-disponibilidad')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onActualizar?.();
    });

    window.TablaComponente.vincularAcciones('tabla-disponibilidad', {
      editar: (id) => onEditar?.(Number(id)),
      eliminar: (id) => onEliminar?.(Number(id)),
    });
  },

  mostrarAlerta(texto, error = false) {
    window.Utilidades.mostrarAlerta('alerta-global', texto, error);
  },

  mostrarErrorModal(texto) {
    window.Utilidades.mostrarAlerta('alerta-editar-disponibilidad', texto, true, { duracionMs: 0 });
  },

  obtenerDatosCreacion() {
    return {
      dia_semana: document.getElementById('disponibilidad-dia')?.value || '',
      hora_inicio: document.getElementById('disponibilidad-inicio')?.value || '',
      hora_fin: document.getElementById('disponibilidad-fin')?.value || '',
    };
  },

  limpiarFormularioCreacion() {
    document.getElementById('form-disponibilidad')?.reset();
  },

  setCargandoCreacion(cargando) {
    window.Utilidades.setBotonCargando('btn-guardar-disponibilidad', cargando, '+ Agregar franja', 'Guardando...');
  },

  enfocarBotonAgregar() {
    document.getElementById('btn-guardar-disponibilidad')?.focus();
  },

  obtenerDatosEdicion() {
    return {
      id: document.getElementById('editar-disponibilidad-id')?.value || '',
      dia_semana: document.getElementById('editar-disponibilidad-dia')?.value || '',
      hora_inicio: document.getElementById('editar-disponibilidad-inicio')?.value || '',
      hora_fin: document.getElementById('editar-disponibilidad-fin')?.value || '',
    };
  },

  setCargandoEdicion(cargando) {
    const btn = document.querySelector('#form-editar-disponibilidad button[type="submit"]');
    window.Utilidades.setBotonCargando(btn, cargando, 'Guardar cambios', 'Guardando...');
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
    window.ModalComponente.abrir('modal-editar-disponibilidad', 'editar-disponibilidad-dia', {
      alCerrar: () => document.getElementById('form-editar-disponibilidad')?.reset(),
    });
  },

  cerrarModalEdicion(restaurarFoco = true) {
    document.getElementById('form-editar-disponibilidad')?.reset();
    window.ModalComponente.cerrar('modal-editar-disponibilidad', restaurarFoco);
  },

  abrirModalConfirmarEliminar(franja, onConfirmar) {
    const { capitalizar } = window.Utilidades;
    window.ModalComponente.confirmar({
      modalId: 'modal-confirmar-eliminar-disponibilidad',
      mensajeId: 'confirmar-eliminar-disp-mensaje',
      btnConfirmarId: 'btn-confirmar-eliminar-disp',
      titulo: 'Eliminar franja horaria',
      mensaje: `¿Deseas eliminar la franja de ${capitalizar(franja.dia_semana)} (${franja.hora_inicio} - ${franja.hora_fin})?`,
      textoConfirmar: 'Eliminar',
      textoCargando: 'Eliminando...',
      variante: 'danger',
      onConfirmar,
    });
  },

  cerrarModalConfirmarEliminar() {
    window.ModalComponente.cerrar('modal-confirmar-eliminar-disponibilidad');
  },
};

window.DisponibilidadVista = DisponibilidadVista;
