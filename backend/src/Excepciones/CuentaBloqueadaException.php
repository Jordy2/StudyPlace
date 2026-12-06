<?php

namespace App\Excepciones;

use DomainException;

/** Excepción lanzada cuando la cuenta está suspendida o bloqueada por tres intentos fallidos. */
class CuentaBloqueadaException extends DomainException {
  public function __construct(string $motivo = 'Su cuenta ha sido bloqueada tras 3 intentos fallidos de inicio de sesión.') {
    parent::__construct($motivo, 423);
  }
}
