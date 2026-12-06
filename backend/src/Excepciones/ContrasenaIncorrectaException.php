<?php

namespace App\Excepciones;

use DomainException;

/** Excepción lanzada cuando la contraseña no coincide y aún restan intentos antes del bloqueo. */
class ContrasenaIncorrectaException extends DomainException {
  private int $intentosRestantes;

  public function __construct(int $intentosRestantes) {
    $this->intentosRestantes = max(0, $intentosRestantes);
    parent::__construct(
      "Credenciales incorrectas. Te quedan {$this->intentosRestantes} intento(s) antes del bloqueo.",
      401
    );
  }

  public function getIntentosRestantes(): int {
    return $this->intentosRestantes;
  }
}
