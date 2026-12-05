<?php

namespace App\Contratos;

interface ValidadorReservaInterface {
  public function soporta(string $fase): bool;

  public function validar(array $contexto): void;
}
