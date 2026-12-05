<?php

namespace App\Controladores;

use App\Contratos\AuditoriaServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use Throwable;

/** Controlador REST de consulta de auditoría administrativa (GET; rol administrador). */
class AuditoriaControlador extends ControladorBase {
  public function __construct(
    private AuditoriaServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();

    if ($metodo !== 'GET') {
      $this->responderError('Método HTTP no soportado: ' . $metodo, 405);
    }

    $this->authMiddleware->verificarRol('administrador');

    try {
      $limite = isset($_GET['limite']) ? (int) $_GET['limite'] : 100;
      $this->responderExito($this->servicio->listar($limite), 200);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'AuditoriaControlador', 'Error interno al consultar la auditoría.');
    }
  }
}
