<?php

namespace App\Contratos;

/** Contrato del motor de puntos XP y niveles académicos (RF20, RNF8). */
interface GamificacionServicioInterface {
  /** Retorna los puntos otorgados (0 si ya se habían dado o la regla no existe). */
  public function otorgarPuntos(int $usuarioId, string $accion, string $referencia = ''): int;

  public function obtenerXpTotal(int $usuarioId): int;

  /** Retorna nivel, xp actual y datos para la barra de progreso. */
  public function calcularNivel(int $xp): array;

  /** Retorna el resumen de logros del Primer Parcial (nivel, XP, historial y reglas). */
  public function obtenerResumenLogros(int $usuarioId): array;
}
