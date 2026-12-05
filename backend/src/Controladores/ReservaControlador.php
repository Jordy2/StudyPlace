<?php

namespace App\Controladores;

use App\Contratos\ReservaServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use InvalidArgumentException;
use Throwable;

/** Controlador REST de reservas individuales/grupales, unión y cancelación (GET/POST/DELETE). */
class ReservaControlador extends ControladorBase {
  public function __construct(
    private ReservaServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();

    try {
      if ($metodo === 'GET') {
        $usuario = $this->authMiddleware->verificarRol(['estudiante', 'mentor']);
        $usuarioId = (int) $usuario->getId();

        if ($usuario->tieneRol('mentor')) {
          $this->responderExito($this->servicio->listarPorMentor($usuarioId), 200);
        }

        if (isset($_GET['disponibles']) && $_GET['disponibles'] === '1') {
          $this->responderExito($this->servicio->listarGrupalesDisponibles($usuarioId), 200);
        }

        $this->responderExito($this->servicio->listarPorEstudiante($usuarioId), 200);
      }

      if ($metodo === 'POST') {
        $usuario = $this->authMiddleware->verificarRol('estudiante');
        $datos = $this->obtenerCuerpoJson();
        $accion = trim((string) ($_GET['accion'] ?? $datos['accion'] ?? 'crear'));

        if ($accion === 'unirse') {
          $reservaId = (int) ($_GET['id'] ?? $datos['reserva_id'] ?? $datos['id'] ?? 0);
          $reserva = $this->servicio->unirseReserva($reservaId, (int) $usuario->getId());
          $this->responderExito($reserva, 200, 'Te uniste a la tutoría grupal correctamente.');
        }

        $reserva = $this->servicio->crearReserva((int) $usuario->getId(), $datos);
        $this->responderExito($reserva, 201, 'Reserva registrada correctamente.');
      }

      if ($metodo === 'DELETE') {
        $usuario = $this->authMiddleware->verificarRol('estudiante');
        $datos = $this->obtenerCuerpoJson();
        $reservaId = (int) ($_GET['id'] ?? $datos['id'] ?? 0);

        $cancelada = $this->servicio->cancelarParticipacion($reservaId, (int) $usuario->getId());
        if (!$cancelada) {
          $this->responderError('No se encontró una participación activa en esa reserva.', 404);
        }

        $this->responderExito(null, 200, 'Participación cancelada correctamente.');
      }

      $this->responderError('Método HTTP no soportado: ' . $metodo, 405);
    } catch (InvalidArgumentException $e) {
      $mensaje = $e->getMessage();
      $codigo = 400;
      if (str_contains($mensaje, 'no existe')) {
        $codigo = 404;
      } elseif (
        str_contains($mensaje, 'choque') ||
        str_contains($mensaje, 'ya tiene') ||
        str_contains($mensaje, 'Ya tienes') ||
        str_contains($mensaje, 'ya está') ||
        str_contains($mensaje, 'Ya estás') ||
        str_contains($mensaje, 'cupo máximo')
      ) {
        $codigo = 409;
      }
      $this->responderError($mensaje, $codigo);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'ReservaControlador', 'Error interno al procesar la reserva.', 409);
    }
  }
}
