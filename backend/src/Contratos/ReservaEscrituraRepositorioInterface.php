<?php

namespace App\Contratos;

use App\Modelos\Reserva;

interface ReservaEscrituraRepositorioInterface {
  public function crear(Reserva $reserva): Reserva;

  public function agregarParticipante(int $reservaId, int $estudianteId): bool;

  public function cancelarParticipacion(int $reservaId, int $estudianteId): bool;

  public function actualizarEstadoSistema(int $reservaId, string $estado): bool;
}
