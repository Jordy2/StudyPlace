<?php

namespace App\Contratos;

/** Contrato de reglas de negocio para creación, unión y cancelación de reservas (RF10, RF11, RNF3). */
interface ReservaServicioInterface {
  public function crearReserva(int $estudianteId, array $datos): array;

  public function unirseReserva(int $reservaId, int $estudianteId): array;

  public function listarPorEstudiante(int $estudianteId): array;

  public function listarPorMentor(int $mentorId): array;

  public function listarGrupalesDisponibles(int $estudianteId): array;

  public function cancelarParticipacion(int $reservaId, int $estudianteId): bool;
}
