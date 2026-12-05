<?php

namespace App\Contratos;

/** Contrato de consultas de lectura y detección de choques sobre reservas (RF10, RF11). */
interface ReservaLecturaRepositorioInterface {
  public function buscarPorId(int $id, bool $bloquear = false): ?array;

  public function esParticipanteActivo(int $reservaId, int $estudianteId): bool;

  public function contarParticipantes(int $reservaId): int;

  public function existeChoqueMentor(
    int $mentorId,
    string $fecha,
    string $inicio,
    string $fin,
    ?int $excluirReservaId = null
  ): bool;

  public function existeChoqueEstudiante(
    int $estudianteId,
    string $fecha,
    string $inicio,
    string $fin
  ): bool;

  public function existeChoqueEspacio(
    int $espacioId,
    string $fecha,
    string $inicio,
    string $fin,
    ?int $excluirReservaId = null
  ): bool;

  public function listarPorEstudiante(int $estudianteId): array;

  public function listarPorMentor(int $mentorId): array;

  public function listarGrupalesDisponibles(int $estudianteId, ?string $fechaActual = null): array;

  public function existeReservaActivaEnDisponibilidad(
    int $disponibilidadId,
    string $fechaActual,
    ?string $nuevoDia = null,
    ?string $nuevoInicio = null,
    ?string $nuevoFin = null
  ): bool;
}
