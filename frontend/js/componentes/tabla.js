/**
 * Componente ligero para renderizado uniforme de tablas (carga/vacío/filas) y delegación de acciones.
 */
const TablaComponente = {
  resolverElemento(elementoOrId) {
    return typeof elementoOrId === 'string'
      ? document.getElementById(elementoOrId)
      : elementoOrId;
  },

  renderizarEstado(tbodyOrId, columnas, mensaje, clase = 'empty-cell') {
    const tbody = TablaComponente.resolverElemento(tbodyOrId);
    if (!tbody) return;

    const textoSeguro = window.Utilidades
      ? window.Utilidades.escaparHtml(mensaje)
      : String(mensaje ?? '');
    tbody.innerHTML = `<tr><td colspan="${Number(columnas)}" class="${clase}">${textoSeguro}</td></tr>`;
  },

  renderizarFilas(tbodyOrId, filas, columnas, mensajeVacio, renderFilaHtml) {
    const tbody = TablaComponente.resolverElemento(tbodyOrId);
    if (!tbody) return;

    if (!Array.isArray(filas) || filas.length === 0) {
      TablaComponente.renderizarEstado(tbody, columnas, mensajeVacio);
      return;
    }

    tbody.innerHTML = filas.map((fila, indice) => renderFilaHtml(fila, indice)).join('');
  },

  vincularAcciones(contenedorOrId, mapaAcciones = {}) {
    const contenedor = TablaComponente.resolverElemento(contenedorOrId);
    if (!contenedor || contenedor.dataset.accionesInit === '1') return;
    contenedor.dataset.accionesInit = '1';

    contenedor.addEventListener('click', (e) => {
      const boton = e.target.closest('button[data-accion], a[data-accion]');
      if (!boton || !contenedor.contains(boton)) return;

      const accion = boton.dataset.accion;
      const handler = mapaAcciones[accion];
      if (typeof handler === 'function') {
        handler(boton.dataset.id, boton, e);
      }
    });
  },
};

window.TablaComponente = TablaComponente;
