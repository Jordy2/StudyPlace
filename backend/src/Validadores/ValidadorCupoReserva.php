<?php

namespace App\Validadores;

use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

class ValidadorCupoReserva implements ValidadorReservaInterface {
  public function soporta(string $fase): bool {
    return $fase === 'unirse';
  }

  public function validar(array $contexto): void {
    $reserva = $contexto['reserva'] ?? null;
    $participantes = (int) ($contexto['participantes'] ?? 0);

    if (!$reserva) {
      throw new InvalidArgumentException('La reserva no existe.');
    }

    if (($reserva['tipo'] ?? '') !== 'grupal') {
      throw new InvalidArgumentException('Esta reserva no admite más participantes.');
    }

    if ($participantes >= (int) ($reserva['cupo_maximo'] ?? 0)) {
      throw new InvalidArgumentException('La reserva ya alcanzó su cupo máximo.');
    }
  }
}
