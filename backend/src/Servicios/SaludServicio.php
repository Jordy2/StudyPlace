<?php

namespace App\Servicios;

use App\Contratos\SaludRepositorioInterface;
use App\Contratos\SaludServicioInterface;

class SaludServicio implements SaludServicioInterface {
  public function __construct(private SaludRepositorioInterface $saludRepo) {}

  public function obtenerEstado(): array {
    $this->saludRepo->verificarConexion();

    return [
      'estado' => 'ok',
      'db' => 'conectada',
    ];
  }
}
