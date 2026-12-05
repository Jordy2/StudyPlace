<?php

namespace App\Contratos;

interface BusquedaMentoresServicioInterface {
  public function buscarMentores(?int $materiaId, ?string $dia): array;
}
