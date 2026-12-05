<?php

namespace App\Validadores;

use App\Contratos\UsuarioRepositorioInterface;
use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

class ValidadorDisponibilidadReserva implements ValidadorReservaInterface {
  public function __construct(
    private ?UsuarioRepositorioInterface $usuarioRepo = null
  ) {}

  public function soporta(string $fase): bool {
    return $fase === 'crear_transaccion';
  }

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

    if ($this->usuarioRepo !== null) {
      $mentor = $this->usuarioRepo->buscarPorId($mentorId);
      if (!$mentor || !$mentor->esActivo() || !$mentor->tieneRol('mentor')) {
        throw new InvalidArgumentException('El mentor seleccionado no está disponible.');
      }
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
