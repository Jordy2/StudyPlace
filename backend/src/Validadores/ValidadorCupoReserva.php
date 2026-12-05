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
    $estudianteId = (int) ($contexto['estudiante_id'] ?? 0);
    $participanteActivo = (bool) ($contexto['participante_activo'] ?? false);
    $participantes = (int) ($contexto['participantes'] ?? 0);

    if (!$reserva) {
      throw new InvalidArgumentException('La reserva no existe.');
    }

    if (($reserva['tipo'] ?? '') !== 'grupal') {
      throw new InvalidArgumentException('Esta reserva no admite más participantes.');
    }

    if (!in_array($reserva['estado'] ?? '', ['pendiente', 'aceptada'], true)) {
      throw new InvalidArgumentException('La reserva no está disponible.');
    }

    if (($reserva['fecha'] ?? '') < date('Y-m-d')) {
      throw new InvalidArgumentException('No puedes unirte a una reserva pasada.');
    }

    if ((int) ($reserva['mentor_id'] ?? 0) === $estudianteId) {
      throw new InvalidArgumentException('El mentor no puede inscribirse como estudiante en su tutoría.');
    }

    if ((int) ($reserva['solicitante_id'] ?? 0) === $estudianteId) {
      throw new InvalidArgumentException('Ya eres el solicitante de esta reserva.');
    }

    if ($participanteActivo) {
      throw new InvalidArgumentException('Ya estás inscrito en esta reserva.');
    }

    if ($participantes >= (int) ($reserva['cupo_maximo'] ?? 0)) {
      throw new InvalidArgumentException('La reserva ya alcanzó su cupo máximo.');
    }
  }
}
