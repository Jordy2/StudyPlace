<?php

namespace App\Controladores;

use App\Contratos\BusquedaMentoresServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use Throwable;

/** Controlador REST de búsqueda filtrada de mentores (GET; usuario autenticado). */
class BusquedaControlador extends ControladorBase {
  public function __construct(
    private BusquedaMentoresServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    if ($this->resolverMetodoHttp() !== 'GET') {
      $this->responderError('Método no permitido. Se espera GET.', 405);
    }

    $this->authMiddleware->autenticar();

    try {
      $materiaId = isset($_GET['materia_id']) && $_GET['materia_id'] !== '' ? (int)$_GET['materia_id'] : null;
      $dia = isset($_GET['dia']) && $_GET['dia'] !== '' ? (string)$_GET['dia'] : null;
      $mentores = $this->servicio->buscarMentores($materiaId, $dia);

      $this->responderExito($mentores, 200);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'BusquedaControlador', 'Error interno al buscar mentores.');
    }
  }
}
