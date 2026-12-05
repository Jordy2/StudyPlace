<?php

namespace App\Contratos;

interface ValidadorReservaInterface {
  public function soporta(string $operacion): bool;

  public function validar(array $contexto): void;
}
