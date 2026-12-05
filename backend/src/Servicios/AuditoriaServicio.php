<?php

namespace App\Servicios;

use App\Contratos\AuditoriaRepositorioInterface;
use App\Contratos\AuditoriaServicioInterface;
use InvalidArgumentException;

/**
 * Servicio de registro y consulta de auditoría de acciones administrativas (RF19, RNF7).
 */
class AuditoriaServicio implements AuditoriaServicioInterface {
  public function __construct(private AuditoriaRepositorioInterface $auditoriaRepo) {
  }

  public function registrar(int $adminId, string $accion, ?int $usuarioAfectadoId, ?string $detalle = null): void {
    $accion = trim($accion);
    if ($adminId <= 0 || $accion === '') {
      throw new InvalidArgumentException('Los datos de auditoría no son válidos.');
    }

    $this->auditoriaRepo->registrar($adminId, $accion, $usuarioAfectadoId, $detalle);
  }

  public function listar(int $limite = 100): array {
    $limite = max(1, min($limite, 500));
    return $this->auditoriaRepo->listar($limite);
  }
}
