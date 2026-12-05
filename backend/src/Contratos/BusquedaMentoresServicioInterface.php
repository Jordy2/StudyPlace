<?php

namespace App\Contratos;

/** Contrato de búsqueda y agrupación de mentores por materia dominada y día disponible (RF9). */
interface BusquedaMentoresServicioInterface {
  public function buscarMentores(?int $materiaId, ?string $dia): array;
}
