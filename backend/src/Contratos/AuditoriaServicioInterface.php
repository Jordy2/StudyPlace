<?php

namespace App\Contratos;

/** Contrato del servicio de consulta y registro de auditoría administrativa (RF19). */
interface AuditoriaServicioInterface {
  public function registrar(int $adminId, string $accion, ?int $usuarioAfectadoId, ?string $detalle = null): void;
  public function listar(int $limite = 100): array;
}
