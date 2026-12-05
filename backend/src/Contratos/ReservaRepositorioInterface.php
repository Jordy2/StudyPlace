<?php

namespace App\Contratos;

use App\Modelos\Reserva;

interface ReservaRepositorioInterface {
  public function iniciarTransaccion(): void;

  public function confirmarTransaccion(): void;

  public function revertirTransaccion(): void;

  public function bloquearDisponibilidad(int $id): ?array;

  public function bloquearEspacio(int $id): ?array;

  /** Bloquea filas de usuarios para serializar validaciones de conflictos. */
  public function bloquearUsuarios(array $ids): void;

  public function crear(Reserva $reserva): Reserva;

  public function buscarPorId(int $id, bool $bloquear = false): ?array;

  public function agregarParticipante(int $reservaId, int $estudianteId): bool;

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

  public function cancelarParticipacion(int $reservaId, int $estudianteId): bool;

  public function actualizarEstadoSistema(int $reservaId, string $estado): bool;
}
