<?php

namespace App\Contratos;

/** Contrato de bloqueos pesimistas (FOR UPDATE) para prevenir condiciones de carrera en reservas (RNF3). */
interface ReservaBloqueoInterface {
  public function bloquearDisponibilidad(int $id): ?array;

  public function bloquearEspacio(int $id): ?array;

  /** Bloquea filas de usuarios para serializar validaciones de conflictos. */
  public function bloquearUsuarios(array $ids): void;
}
