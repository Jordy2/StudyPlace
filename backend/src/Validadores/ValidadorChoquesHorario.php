<?php

namespace App\Validadores;

use App\Contratos\ReservaLecturaRepositorioInterface;
use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

/**
 * Garantiza que ni el mentor ni el estudiante tengan reservas activas solapadas (fases: crear_transaccion, unirse).
 */
class ValidadorChoquesHorario implements ValidadorReservaInterface {
  public function __construct(private ReservaLecturaRepositorioInterface $reservaRepo) {}

  public function soporta(string $fase): bool {
    return $fase === 'crear_transaccion' || $fase === 'unirse';
  }

  /**
   * @param array<string, mixed> $contexto Claves esperadas: fase, estudiante_id, fecha, hora_inicio, hora_fin y mentor_id al crear.
   * @throws InvalidArgumentException Si existe solapamiento de horario para mentor o estudiante.
   */
  public function validar(array $contexto): void {
    $fase = (string) ($contexto['fase'] ?? '');
    $estudianteId = (int) ($contexto['estudiante_id'] ?? 0);
    $fecha = (string) ($contexto['fecha'] ?? '');
    $inicio = (string) ($contexto['hora_inicio'] ?? '');
    $fin = (string) ($contexto['hora_fin'] ?? '');

    if ($fase === 'crear_transaccion') {
      $mentorId = (int) ($contexto['mentor_id'] ?? 0);
      if ($this->reservaRepo->existeChoqueMentor($mentorId, $fecha, $inicio, $fin)) {
        throw new InvalidArgumentException('El mentor ya tiene una reserva en ese horario.');
      }
    }

    if ($this->reservaRepo->existeChoqueEstudiante($estudianteId, $fecha, $inicio, $fin)) {
      throw new InvalidArgumentException('Ya tienes otra tutoría en ese horario.');
    }
  }
}
