<?php

namespace App\Excepciones;

use InvalidArgumentException;

/** Excepción lanzada cuando una operación de reserva viola una regla de conflicto (choque horario o cupo agotado). */
class ConflictoReservaException extends InvalidArgumentException {
  public function __construct(string $mensaje) {
    parent::__construct($mensaje, 409);
  }
}
