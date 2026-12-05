<?php

namespace App\Contratos;

/** Contrato del servicio de diagnóstico de salud de la API. */
interface SaludServicioInterface {
  public function obtenerEstado(): array;
}
