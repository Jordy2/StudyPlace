<?php

namespace App\Validadores;

use App\Contratos\ValidadorReservaInterface;
use App\Excepciones\ConflictoReservaException;
use InvalidArgumentException;

/**
 * Valida la modalidad grupal y la disponibilidad de cupos libres en la reserva (fase: unirse).
 */
class ValidadorCupoReserva implements ValidadorReservaInterface {
  public function soporta(string $fase): bool {
    return $fase === 'unirse';
  }

  /**
   * @param array<string, mixed> $contexto Claves esperadas: reserva, participantes.
   * @throws InvalidArgumentException Si la reserva es individual o alcanzó su cupo máximo.
   */
  public function validar(array $contexto): void {
    $reserva = $contexto['reserva'] ?? null;
    $participantes = (int) ($contexto['participantes'] ?? 0);

    if (!$reserva) {
      throw new InvalidArgumentException('La reserva no existe.');
    }

    if (($reserva['tipo'] ?? '') !== 'grupal') {
      throw new ConflictoReservaException('Esta reserva no admite más participantes.');
    }

    if ($participantes >= (int) ($reserva['cupo_maximo'] ?? 0)) {
      throw new ConflictoReservaException('La reserva ya alcanzó su cupo máximo.');
    }
  }
}
