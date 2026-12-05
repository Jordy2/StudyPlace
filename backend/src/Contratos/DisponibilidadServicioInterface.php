<?php

namespace App\Contratos;

use App\Modelos\Disponibilidad;

/** Contrato de reglas de negocio para la gestión de franjas horarias del mentor (RF7). */
interface DisponibilidadServicioInterface {
  public function listarPorMentor(int $mentorId): array;
  public function crear(int $mentorId, array $datos): Disponibilidad;
  public function actualizar(int $mentorId, int $id, array $datos): Disponibilidad;
  public function eliminar(int $mentorId, int $id): bool;
}
