<?php

namespace App\Contratos;

/** Contrato de persistencia para la bitácora de acciones administrativas (RF19, RNF7). */
interface AuditoriaRepositorioInterface {
  public function registrar(int $adminId, string $accion, ?int $usuarioAfectadoId, ?string $detalle = null): void;
  public function listar(int $limite = 100): array;
}
