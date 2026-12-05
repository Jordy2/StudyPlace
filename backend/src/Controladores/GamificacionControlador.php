<?php

namespace App\Controladores;

use App\Contratos\GamificacionServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use InvalidArgumentException;
use Throwable;

/** Controlador REST de resumen de logros, nivel y puntos XP del usuario autenticado (GET). */
class GamificacionControlador extends ControladorBase {
  public function __construct(
    private GamificacionServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();

    if ($metodo !== 'GET') {
      $this->responderError('Método HTTP no soportado: ' . $metodo, 405);
    }

    $usuario = $this->authMiddleware->autenticar();

    try {
      $resumen = $this->servicio->obtenerResumenLogros((int) $usuario->getId());
      $this->responderExito($resumen, 200);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'GamificacionControlador', 'Error interno al consultar logros y puntos XP.');
    }
  }
}
