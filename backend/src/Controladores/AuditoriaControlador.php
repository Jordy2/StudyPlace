<?php

namespace App\Controladores;

use App\Contratos\AuditoriaServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use Throwable;

class AuditoriaControlador {
  public function __construct(
    private AuditoriaServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    $metodo = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

    if ($metodo !== 'GET') {
      respuestaError('Método HTTP no soportado: ' . $metodo, 405);
    }

    $this->authMiddleware->verificarRol('administrador');

    try {
      $limite = isset($_GET['limite']) ? (int) $_GET['limite'] : 100;
      respuestaJson(true, $this->servicio->listar($limite), 200);
    } catch (Throwable $e) {
      error_log('[StudyPlace][AuditoriaControlador] ' . $e->getMessage());
      respuestaError('Error interno al consultar la auditoría.', 500);
    }
  }
}
