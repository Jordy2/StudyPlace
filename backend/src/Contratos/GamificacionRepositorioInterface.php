<?php

namespace App\Contratos;

/** Contrato de persistencia para reglas de puntos XP e historial idempotente (RF20, RNF8). */
interface GamificacionRepositorioInterface {
  public function obtenerReglaActiva(string $accion): ?array;

  /** Devuelve true si insertó, false si ya existía (puntos ya otorgados). */
  public function registrarXp(int $usuarioId, string $accion, string $referencia, int $puntos): bool;

  public function obtenerXpTotal(int $usuarioId): int;

  public function obtenerHistorialPorUsuario(int $usuarioId, int $limite = 50): array;

  public function listarReglasActivas(): array;
}
