<?php

namespace App\Controladores;

use App\Contratos\SolicitudServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use InvalidArgumentException;
use Throwable;

/** Controlador REST de solicitudes de tutoría: el mentor lista, acepta o rechaza (GET/POST; rol mentor, RF12). */
class SolicitudControlador extends ControladorBase {
  public function __construct(
    private SolicitudServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();

    try {
      $usuario = $this->authMiddleware->verificarRol('mentor');
      $mentorId = (int) $usuario->getId();

      if ($metodo === 'GET') {
        $estado = (string) ($_GET['estado'] ?? 'pendiente');
        $this->responderExito($this->servicio->listarSolicitudes($mentorId, $estado), 200);
      }

      if ($metodo === 'POST') {
        $datos = $this->obtenerCuerpoJson();
        $accion = trim((string) ($_GET['accion'] ?? $datos['accion'] ?? ''));
        $reservaId = (int) ($_GET['id'] ?? $datos['reserva_id'] ?? $datos['id'] ?? 0);

        if ($accion === 'aceptar') {
          $solicitud = $this->servicio->aceptarSolicitud($reservaId, $mentorId);
          $this->responderExito($solicitud, 200, 'Solicitud aceptada correctamente.');
        }

        if ($accion === 'rechazar') {
          $solicitud = $this->servicio->rechazarSolicitud($reservaId, $mentorId);
          $this->responderExito($solicitud, 200, 'Solicitud rechazada correctamente.');
        }

        throw new InvalidArgumentException('La acción no es válida. Usa "aceptar" o "rechazar".');
      }

      $this->responderError('Método HTTP no soportado: ' . $metodo, 405);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'SolicitudControlador', 'Error interno al procesar la solicitud.', 403);
    }
  }
}
