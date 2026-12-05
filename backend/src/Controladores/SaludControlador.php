<?php

namespace App\Controladores;

use App\Contratos\SaludServicioInterface;
use Throwable;

/** Controlador REST del endpoint de diagnóstico de salud de la API y base de datos (GET). */
class SaludControlador extends ControladorBase {
  public function __construct(private SaludServicioInterface $saludServicio) {}

  public function manejar(): void {
    if ($this->resolverMetodoHttp() !== 'GET') {
      $this->responderError('Método no permitido. Se espera GET.', 405);
    }

    try {
      $estado = $this->saludServicio->obtenerEstado();
    } catch (Throwable $e) {
      error_log('[StudyPlace][SaludControlador] ' . $e->getMessage());
      $this->responderError('Servicio temporalmente no disponible: fallo de conexión con la base de datos.', 503);
    }

    $this->responderExito($estado, 200, 'Servicio operativo');
  }
}
