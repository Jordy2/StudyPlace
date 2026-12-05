<?php

namespace App\Validadores;

use App\Contratos\UsuarioRepositorioInterface;
use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

/**
 * Verifica que la franja del mentor esté activa, pertenezca a un mentor habilitado y cubra el día/horario pedido (fase: crear_transaccion).
 */
class ValidadorDisponibilidadReserva implements ValidadorReservaInterface {
  public function __construct(
    private UsuarioRepositorioInterface $usuarioRepo
  ) {}

  public function soporta(string $fase): bool {
    return $fase === 'crear_transaccion';
  }

  /**
   * @param array<string, mixed> $contexto Claves esperadas: disponibilidad, estudiante_id, dia_semana, hora_inicio, hora_fin.
   * @throws InvalidArgumentException Si el mentor o la franja no cumplen las condiciones de reserva.
   */
  public function validar(array $contexto): void {
    $disponibilidad = $contexto['disponibilidad'] ?? null;
    if (!$disponibilidad) {
      throw new InvalidArgumentException('La disponibilidad no existe o está inactiva.');
    }

    $mentorId = (int) $disponibilidad['mentor_id'];
    $estudianteId = (int) ($contexto['estudiante_id'] ?? 0);

    if ($mentorId === $estudianteId) {
      throw new InvalidArgumentException('No puedes reservar una tutoría contigo mismo.');
    }

    $mentor = $this->usuarioRepo->buscarPorId($mentorId);
    if (!$mentor || !$mentor->esActivo() || !$mentor->tieneRol('mentor')) {
      throw new InvalidArgumentException('El mentor seleccionado no está disponible.');
    }

    $dia = (string) ($contexto['dia_semana'] ?? '');
    if ($dia !== $disponibilidad['dia_semana']) {
      throw new InvalidArgumentException('El mentor no tiene disponibilidad ese día.');
    }

    $inicio = (string) ($contexto['hora_inicio'] ?? '');
    $fin = (string) ($contexto['hora_fin'] ?? '');

    if (
      $inicio < substr((string) $disponibilidad['hora_inicio'], 0, 5) ||
      $fin > substr((string) $disponibilidad['hora_fin'], 0, 5)
    ) {
      throw new InvalidArgumentException('El horario está fuera de la disponibilidad del mentor.');
    }
  }
}
