/** Vista de nivel, barra de progreso accesible (aria-valuenow), reglas e historial XP. */
const GamificacionVista = {
  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError, { duracionMs: 0 });
  },

  renderizarResumenNivel(nivel) {
    if (!nivel) return;

    const nivelEl = document.getElementById('logros-nivel');
    const xpTotalEl = document.getElementById('logros-xp-total');
    const progresoTextoEl = document.getElementById('logros-progreso-texto');
    const porcentajeEl = document.getElementById('logros-progreso-porcentaje');
    const barraEl = document.getElementById('logros-barra-progreso');
    const trackEl = barraEl?.closest('[role="progressbar"]');
    const porcentaje = Math.min(100, Math.max(0, Number(nivel.progreso_porcentaje) || 0));

    if (nivelEl) nivelEl.textContent = `Nivel ${nivel.nivel}`;
    if (xpTotalEl) xpTotalEl.textContent = `${nivel.xp} XP totales`;
    if (progresoTextoEl) {
      progresoTextoEl.textContent = `${nivel.xp_nivel_actual} / ${nivel.xp_para_siguiente} XP para el siguiente nivel`;
    }
    if (porcentajeEl) porcentajeEl.textContent = `${porcentaje}%`;
    if (barraEl) barraEl.style.width = `${porcentaje}%`;
    if (trackEl) trackEl.setAttribute('aria-valuenow', String(porcentaje));
  },

  renderizarReglas(reglas) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-reglas-body',
      reglas,
      3,
      'No hay reglas activas configuradas.',
      (regla) => `
        <tr>
          <td><strong>${escaparHtml(regla.descripcion)}</strong></td>
          <td class="text-muted"><code>${escaparHtml(regla.accion)}</code></td>
          <td><span class="badge badge-activo">+${Number(regla.puntos)} XP</span></td>
        </tr>
      `
    );
  },

  renderizarHistorial(historial) {
    const { escaparHtml } = window.Utilidades;
    window.TablaComponente.renderizarFilas(
      'tabla-historial-body',
      historial,
      4,
      'Aún no has acumulado puntos XP. ¡Completa tu perfil, configura disponibilidad o solicita una tutoría!',
      (item) => `
        <tr>
          <td>${escaparHtml(item.descripcion)}</td>
          <td class="text-muted">${item.referencia ? `#${escaparHtml(item.referencia)}` : 'Única vez'}</td>
          <td><span class="badge badge-activo">+${Number(item.puntos)} XP</span></td>
          <td class="nowrap text-muted">${escaparHtml(item.created_at)}</td>
        </tr>
      `
    );
  },
};

window.GamificacionVista = GamificacionVista;
