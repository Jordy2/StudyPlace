<?php

namespace App\Excepciones;

use DomainException;

/** Excepción lanzada cuando no existe una cuenta asociada al correo indicado. */
class UsuarioNoExistenteException extends DomainException {
  public function __construct(string $correo) {
    parent::__construct("No existe una cuenta registrada con el correo {$correo}.", 404);
  }
}
