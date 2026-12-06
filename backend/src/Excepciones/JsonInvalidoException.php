<?php

namespace App\Excepciones;

use InvalidArgumentException;

/** Excepción lanzada cuando el cuerpo JSON recibido en una petición está malformado o no es un objeto/arreglo. */
class JsonInvalidoException extends InvalidArgumentException {
  public function __construct(string $mensaje = 'El cuerpo de la petición no contiene un JSON válido.') {
    parent::__construct($mensaje, 400);
  }
}
