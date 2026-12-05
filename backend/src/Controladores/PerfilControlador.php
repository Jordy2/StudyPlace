<?php

namespace App\Controladores;

use App\Contratos\PerfilServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use DomainException;
use InvalidArgumentException;
use Throwable;

/** Controlador REST de consulta y edición del perfil personal y materias del mentor (GET/POST/PUT). */
class PerfilControlador extends ControladorBase {
  private PerfilServicioInterface $perfilServicio;
  private AutenticacionMiddleware $authMiddleware;

  public function __construct(
    PerfilServicioInterface $perfilServicio,
    AutenticacionMiddleware $authMiddleware
  ) {
    $this->perfilServicio = $perfilServicio;
    $this->authMiddleware = $authMiddleware;
  }

  public function ver(): void {
    $usuario = $this->authMiddleware->autenticar();

    try {
      $perfil = $this->perfilServicio->obtenerPerfil((int)$usuario->getId());
      $this->responderExito($perfil, 200);
    } catch (InvalidArgumentException $e) {
      $this->responderError($e->getMessage(), 404);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'PerfilControlador::ver', 'Error interno al consultar el perfil.');
    }
  }

  public function actualizar(): void {
    $usuario = $this->authMiddleware->autenticar();
    $datos = $this->obtenerCuerpoJson();

    try {
      $perfilActualizado = $this->perfilServicio->actualizarPerfil((int)$usuario->getId(), $datos);
      $this->responderExito($perfilActualizado, 200, 'Perfil actualizado exitosamente.');
    } catch (InvalidArgumentException $e) {
      $codigo = str_contains($e->getMessage(), 'no existe') ? 404 : 400;
      $this->responderError($e->getMessage(), $codigo);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'PerfilControlador::actualizar', 'Error interno al actualizar perfil.');
    }
  }

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();

    switch ($metodo) {
      case 'GET':
        $this->ver();
        break;

      case 'POST':
      case 'PUT':
        $this->actualizar();
        break;

      default:
        $this->responderError('Método HTTP no soportado: ' . $metodo, 405);
        break;
    }
  }
}
