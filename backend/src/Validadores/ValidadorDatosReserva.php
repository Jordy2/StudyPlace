<?php

namespace App\Validadores;

use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

/**
 * Valida la estructura básica, cupos y vigencia temporal de una solicitud de reserva (fase: crear_datos).
 */
class ValidadorDatosReserva implements ValidadorReservaInterface {
  public function soporta(string $fase): bool {
    return $fase === 'crear_datos';
  }

  /**
   * @param array<string, mixed> $contexto Claves esperadas: disponibilidad_id, materia_id, tipo, cupo_maximo, fecha, hora_inicio, hora_fin.
   * @throws InvalidArgumentException Si algún dato de entrada viola las reglas de formato o vigencia.
   */
  public function validar(array $contexto): void {
    $disponibilidadId = (int) ($contexto['disponibilidad_id'] ?? 0);
    $materiaId = (int) ($contexto['materia_id'] ?? 0);
    $tipo = (string) ($contexto['tipo'] ?? '');
    $cupo = (int) ($contexto['cupo_maximo'] ?? 0);
    $fecha = (string) ($contexto['fecha'] ?? '');
    $inicio = (string) ($contexto['hora_inicio'] ?? '');
    $fin = (string) ($contexto['hora_fin'] ?? '');

    if ($disponibilidadId <= 0) {
      throw new InvalidArgumentException('Selecciona una disponibilidad válida.');
    }

    if ($materiaId <= 0) {
      throw new InvalidArgumentException('Selecciona una materia válida.');
    }

    if (!in_array($tipo, ['individual', 'grupal'], true)) {
      throw new InvalidArgumentException('El tipo de reserva no es válido.');
    }

    if ($tipo === 'individual' && $cupo !== 1) {
      throw new InvalidArgumentException('Una reserva individual debe tener un cupo de 1.');
    }

    if ($tipo === 'grupal' && ($cupo < 2 || $cupo > 100)) {
      throw new InvalidArgumentException('El cupo grupal debe estar entre 2 y 100.');
    }

    if (
      !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $inicio) ||
      !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/', $fin) ||
      $inicio >= $fin
    ) {
      throw new InvalidArgumentException('El horario seleccionado no es válido.');
    }

    $fechaObj = \DateTime::createFromFormat('!Y-m-d', $fecha);
    if (!$fechaObj || $fechaObj->format('Y-m-d') !== $fecha) {
      throw new InvalidArgumentException('La fecha no es válida.');
    }

    if ($fecha < date('Y-m-d')) {
      throw new InvalidArgumentException('No puedes reservar en una fecha pasada.');
    }

    if ($fecha === date('Y-m-d') && $inicio <= date('H:i')) {
      throw new InvalidArgumentException('No puedes reservar en un horario que ya pasó.');
    }
  }
}
