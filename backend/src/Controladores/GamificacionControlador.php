<?php

namespace App\Controladores;

use App\Contratos\GamificacionServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use InvalidArgumentException;
use Throwable;

class GamificacionControlador {
  public function __construct(
    private GamificacionServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    $metodo = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

    if ($metodo !== 'GET') {
      respuestaError('Método HTTP no soportado: ' . $metodo, 405);
    }

    $usuario = $this->authMiddleware->autenticar();

    try {
      $resumen = $this->servicio->obtenerResumenLogros((int) $usuario->getId());
      respuestaJson(true, $resumen, 200);
    } catch (InvalidArgumentException $e) {
      respuestaError($e->getMessage(), 400);
    } catch (Throwable $e) {
      error_log('[StudyPlace][GamificacionControlador] ' . $e->getMessage());
      respuestaError('Error interno al consultar logros y puntos XP.', 500);
    }
  }
}
