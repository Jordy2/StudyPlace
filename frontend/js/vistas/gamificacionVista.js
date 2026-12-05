const GamificacionVista = {
  escaparHtml(texto) {
    if (texto === null || texto === undefined) return '';
    const div = document.createElement('div');
    div.textContent = String(texto);
    return div.innerHTML;
  },

  mostrarAlerta(mensaje, esError = false) {
    const alerta = document.getElementById('alerta-global');
    if (!alerta) return;

    alerta.textContent = mensaje;
    alerta.className = `alert visible ${esError ? 'alert-error' : 'alert-success'}`;
  },

  renderizarResumenNivel(nivel) {
    if (!nivel) return;

    const nivelEl = document.getElementById('logros-nivel');
    const xpTotalEl = document.getElementById('logros-xp-total');
    const progresoTextoEl = document.getElementById('logros-progreso-texto');
    const porcentajeEl = document.getElementById('logros-progreso-porcentaje');
    const barraEl = document.getElementById('logros-barra-progreso');

    if (nivelEl) nivelEl.textContent = `Nivel ${nivel.nivel}`;
    if (xpTotalEl) xpTotalEl.textContent = `${nivel.xp} XP totales`;
    if (progresoTextoEl) {
      progresoTextoEl.textContent = `${nivel.xp_nivel_actual} / ${nivel.xp_para_siguiente} XP para el siguiente nivel`;
    }
    if (porcentajeEl) porcentajeEl.textContent = `${nivel.progreso_porcentaje}%`;
    if (barraEl) barraEl.style.width = `${Math.min(100, Math.max(0, nivel.progreso_porcentaje))}%`;
  },

  renderizarReglas(reglas) {
    const tbody = document.getElementById('tabla-reglas-body');
    if (!tbody) return;

    if (!reglas || reglas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--color-text-muted);">No hay reglas activas configuradas.</td></tr>';
      return;
    }

    tbody.innerHTML = reglas.map((regla) => `
      <tr>
        <td><strong>${this.escaparHtml(regla.descripcion)}</strong></td>
        <td style="color: var(--color-text-muted);"><code>${this.escaparHtml(regla.accion)}</code></td>
        <td><span class="badge badge-activo">+${Number(regla.puntos)} XP</span></td>
      </tr>
    `).join('');
  },

  renderizarHistorial(historial) {
    const tbody = document.getElementById('tabla-historial-body');
    if (!tbody) return;

    if (!historial || historial.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--color-text-muted);">Aún no has acumulado puntos XP. ¡Completa tu perfil, configura disponibilidad o solicita una tutoría!</td></tr>';
      return;
    }

    tbody.innerHTML = historial.map((item) => `
      <tr>
        <td>${this.escaparHtml(item.descripcion)}</td>
        <td style="color: var(--color-text-muted);">${item.referencia ? `#${this.escaparHtml(item.referencia)}` : 'Única vez'}</td>
        <td><span class="badge badge-activo">+${Number(item.puntos)} XP</span></td>
        <td style="white-space: nowrap; color: var(--color-text-muted);">${this.escaparHtml(item.created_at)}</td>
      </tr>
    `).join('');
  },
};

window.GamificacionVista = GamificacionVista;
