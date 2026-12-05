<?php

namespace App\Controladores;

use App\Contratos\ReservaServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use InvalidArgumentException;
use Throwable;

class ReservaControlador {
  public function __construct(
    private ReservaServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  private function obtenerCuerpoJson(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
      return !empty($_POST) ? $_POST : [];
    }

    $datos = json_decode($raw, true);
    return is_array($datos) ? $datos : (!empty($_POST) ? $_POST : []);
  }

  public function manejar(): void {
    $metodo = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

    try {
      if ($metodo === 'GET') {
        $usuario = $this->authMiddleware->verificarRol(['estudiante', 'mentor']);
        $usuarioId = (int) $usuario->getId();

        if ($usuario->tieneRol('mentor')) {
          respuestaJson(true, $this->servicio->listarPorMentor($usuarioId), 200);
        }

        if (isset($_GET['disponibles']) && $_GET['disponibles'] === '1') {
          respuestaJson(true, $this->servicio->listarGrupalesDisponibles($usuarioId), 200);
        }

        respuestaJson(true, $this->servicio->listarPorEstudiante($usuarioId), 200);
      }

      if ($metodo === 'POST') {
        $usuario = $this->authMiddleware->verificarRol('estudiante');
        $datos = $this->obtenerCuerpoJson();
        $accion = trim((string) ($_GET['accion'] ?? $datos['accion'] ?? 'crear'));

        if ($accion === 'unirse') {
          $reservaId = (int) ($_GET['id'] ?? $datos['reserva_id'] ?? $datos['id'] ?? 0);
          $reserva = $this->servicio->unirseReserva($reservaId, (int) $usuario->getId());
          respuestaJson(true, $reserva, 200, 'Te uniste a la tutoría grupal correctamente.');
        }

        $reserva = $this->servicio->crearReserva((int) $usuario->getId(), $datos);
        respuestaJson(true, $reserva, 201, 'Reserva registrada correctamente.');
      }

      if ($metodo === 'DELETE') {
        $usuario = $this->authMiddleware->verificarRol('estudiante');
        $datos = $this->obtenerCuerpoJson();
        $reservaId = (int) ($_GET['id'] ?? $datos['id'] ?? 0);

        $cancelada = $this->servicio->cancelarParticipacion($reservaId, (int) $usuario->getId());
        if (!$cancelada) {
          respuestaError('No se encontró una participación activa en esa reserva.', 404);
        }

        respuestaJson(true, null, 200, 'Participación cancelada correctamente.');
      }

      respuestaError('Método HTTP no soportado: ' . $metodo, 405);
    } catch (InvalidArgumentException $e) {
      respuestaError($e->getMessage(), 400);
    } catch (Throwable $e) {
      error_log('[StudyPlace][ReservaControlador] ' . $e->getMessage());
      respuestaError('Error interno al procesar la reserva.', 500);
    }
  }
}
