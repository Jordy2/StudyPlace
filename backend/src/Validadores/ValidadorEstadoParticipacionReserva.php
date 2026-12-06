<?php

namespace App\Validadores;

use App\Contratos\ValidadorReservaInterface;
use App\Excepciones\ConflictoReservaException;
use InvalidArgumentException;

/**
 * Verifica que una reserva esté vigente y el estudiante sea elegible para unirse (fase: unirse).
 */
class ValidadorEstadoParticipacionReserva implements ValidadorReservaInterface {
  public function soporta(string $fase): bool {
    return $fase === 'unirse';
  }

  /**
   * @param array<string, mixed> $contexto Claves esperadas: reserva, estudiante_id, participante_activo.
   * @throws InvalidArgumentException Si la reserva expiró, cambió de estado o el usuario ya participa.
   */
  public function validar(array $contexto): void {
    $reserva = $contexto['reserva'] ?? null;
    $estudianteId = (int) ($contexto['estudiante_id'] ?? 0);
    $participanteActivo = (bool) ($contexto['participante_activo'] ?? false);

    if (!$reserva) {
      throw new InvalidArgumentException('La reserva no existe.');
    }

    if (!in_array($reserva['estado'] ?? '', ['pendiente', 'aceptada'], true)) {
      throw new ConflictoReservaException('La reserva no está disponible.');
    }

    $fecha = (string) ($reserva['fecha'] ?? '');
    $horaInicio = substr((string) ($reserva['hora_inicio'] ?? ''), 0, 5);
    if ($fecha < date('Y-m-d')) {
      throw new InvalidArgumentException('No puedes unirte a una reserva pasada.');
    }

    if ($fecha === date('Y-m-d') && $horaInicio <= date('H:i')) {
      throw new InvalidArgumentException('No puedes unirte a una reserva cuyo horario ya inició o pasó.');
    }

    if ((int) ($reserva['mentor_id'] ?? 0) === $estudianteId) {
      throw new InvalidArgumentException('El mentor no puede inscribirse como estudiante en su tutoría.');
    }

    if ((int) ($reserva['solicitante_id'] ?? 0) === $estudianteId) {
      throw new ConflictoReservaException('Ya eres el solicitante de esta reserva.');
    }

    if ($participanteActivo) {
      throw new ConflictoReservaException('Ya estás inscrito en esta reserva.');
    }
  }
}
