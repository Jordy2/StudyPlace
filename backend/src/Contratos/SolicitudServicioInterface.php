<?php

namespace App\Contratos;

/** Contrato de reglas de negocio para que el mentor gestione las solicitudes de tutoría recibidas (RF12). */
interface SolicitudServicioInterface {
  /**
   * Lista las solicitudes del mentor filtradas por estado ('pendiente' por defecto, 'todas' sin filtro).
   *
   * @return array<int, array<string, mixed>>
   */
  public function listarSolicitudes(int $mentorId, ?string $estado = 'pendiente'): array;

  /**
   * Acepta una solicitud pendiente del mentor, comprobando que no exista choque de horario ni de espacio.
   *
   * @return array<string, mixed>
   */
  public function aceptarSolicitud(int $reservaId, int $mentorId): array;

  /**
   * Rechaza una solicitud pendiente del mentor.
   *
   * @return array<string, mixed>
   */
  public function rechazarSolicitud(int $reservaId, int $mentorId): array;
}
