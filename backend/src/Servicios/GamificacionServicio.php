<?php

namespace App\Servicios;

use App\Contratos\GamificacionRepositorioInterface;
use App\Contratos\GamificacionServicioInterface;
use InvalidArgumentException;

/**
 * Motor de puntos de experiencia (XP) idempotente y cálculo de niveles (RF20, RNF8).
 */
class GamificacionServicio implements GamificacionServicioInterface {
  private const XP_POR_NIVEL = 100;

  public function __construct(private GamificacionRepositorioInterface $repo) {
  }

  /**
   * Otorga XP una única vez por combinación (usuario, acción, referencia) según tabla reglas_puntos.
   */
  public function otorgarPuntos(int $usuarioId, string $accion, string $referencia = ''): int {
    $accion = trim($accion);
    if ($usuarioId <= 0 || $accion === '') {
      return 0;
    }

    $regla = $this->repo->obtenerReglaActiva($accion);
    if ($regla === null) {
      return 0;
    }

    $puntos = (int) $regla['puntos'];
    $nuevo = $this->repo->registrarXp($usuarioId, $accion, trim($referencia), $puntos);

    return $nuevo ? $puntos : 0;
  }

  public function obtenerXpTotal(int $usuarioId): int {
    if ($usuarioId <= 0) {
      throw new InvalidArgumentException('El identificador de usuario no es válido.');
    }

    return $this->repo->obtenerXpTotal($usuarioId);
  }

  public function calcularNivel(int $xp): array {
    $xp = max(0, $xp);
    $nivel = intdiv($xp, self::XP_POR_NIVEL) + 1;
    $xpInicioNivel = ($nivel - 1) * self::XP_POR_NIVEL;

    return [
      'nivel' => $nivel,
      'xp' => $xp,
      'xp_nivel_actual' => $xp - $xpInicioNivel,
      'xp_para_siguiente' => self::XP_POR_NIVEL,
      'progreso_porcentaje' => (int) round((($xp - $xpInicioNivel) / self::XP_POR_NIVEL) * 100),
    ];
  }

  public function obtenerResumenLogros(int $usuarioId): array {
    if ($usuarioId <= 0) {
      throw new InvalidArgumentException('El identificador de usuario no es válido.');
    }

    $xpTotal = $this->repo->obtenerXpTotal($usuarioId);

    return [
      'nivel' => $this->calcularNivel($xpTotal),
      'historial' => $this->repo->obtenerHistorialPorUsuario($usuarioId),
      'reglas' => $this->repo->listarReglasActivas(),
    ];
  }
}
