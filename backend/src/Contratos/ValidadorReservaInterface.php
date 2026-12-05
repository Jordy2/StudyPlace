<?php

namespace App\Contratos;

/**
 * Contrato de regla de validación desacoplada para reservas (Principio Abierto/Cerrado).
 */
interface ValidadorReservaInterface {
  /** Indica si el validador aplica en la fase ('crear_datos', 'crear_transaccion' o 'unirse'). */
  public function soporta(string $fase): bool;

  /**
   * Ejecuta la regla de negocio sobre el contexto recibido.
   *
   * @param array<string, mixed> $contexto
   * @throws \InvalidArgumentException Si la regla de validación no se cumple.
   */
  public function validar(array $contexto): void;
}
