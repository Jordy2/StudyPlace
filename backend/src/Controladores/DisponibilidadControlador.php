<?php

namespace App\Controladores;

use App\Contratos\DisponibilidadServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use DomainException;
use InvalidArgumentException;
use Throwable;

/** Controlador REST para franjas de disponibilidad horaria del mentor (GET/POST/PUT/DELETE; rol mentor). */
class DisponibilidadControlador extends ControladorBase {
  public function __construct(
    private DisponibilidadServicioInterface $servicio,
    private AutenticacionMiddleware $auth
  ) {}

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();
    $usuario = $this->auth->verificarRol('mentor');
    $mentorId = (int)$usuario->getId();
    $body = $this->obtenerCuerpoJson();

    try {
      if ($metodo === 'GET') {
        $respuesta = $this->servicio->listarPorMentor($mentorId);
        $this->responderExito(array_map(fn($d) => $d->toArray(), $respuesta), 200);
      }
      if ($metodo === 'POST') {
        $creada = $this->servicio->crear($mentorId, $body);
        $this->responderExito($creada->toArray(), 201, 'Disponibilidad creada.');
      }
      if ($metodo === 'PUT') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) throw new InvalidArgumentException('ID de disponibilidad requerido.');
        $actualizada = $this->servicio->actualizar($mentorId, $id, $body);
        $this->responderExito($actualizada->toArray(), 200, 'Disponibilidad actualizada.');
      }
      if ($metodo === 'DELETE') {
        $id = (int)($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) throw new InvalidArgumentException('ID de disponibilidad requerido.');
        $this->servicio->eliminar($mentorId, $id);
        $this->responderExito(null, 200, 'Disponibilidad eliminada.');
      }
      $this->responderError('Método HTTP no soportado.', 405);
    } catch (InvalidArgumentException $e) {
      $codigo = str_contains($e->getMessage(), 'no existe') ? 404 : 400;
      $this->responderError($e->getMessage(), $codigo);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'DisponibilidadControlador', 'Error interno al procesar la disponibilidad.', 409);
    }
  }
}
