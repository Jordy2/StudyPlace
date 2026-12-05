<?php

namespace App\Controladores;

use App\Contratos\GestionUsuariosServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use DomainException;
use InvalidArgumentException;
use OutOfBoundsException;
use Throwable;

/** Controlador REST administrativo para listar y moderar cuentas de usuarios (GET/POST/PUT; rol administrador). */
class UsuarioAdminControlador extends ControladorBase {
  private GestionUsuariosServicioInterface $servicio;
  private AutenticacionMiddleware $authMiddleware;

  public function __construct(
    GestionUsuariosServicioInterface $servicio,
    AutenticacionMiddleware $authMiddleware
  ) {
    $this->servicio = $servicio;
    $this->authMiddleware = $authMiddleware;
  }

  public function index(): void {
    $this->authMiddleware->verificarRol('administrador');

    try {
      $usuarios = $this->servicio->listar([
        'rol' => $_GET['rol'] ?? '',
        'estado' => $_GET['estado'] ?? '',
        'q' => $_GET['q'] ?? '',
      ]);
      $this->responderExito($usuarios, 200);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'UsuarioAdminControlador::index', 'Error interno al listar usuarios.');
    }
  }

  public function accion(): void {
    $admin = $this->authMiddleware->verificarRol('administrador');
    $datos = $this->obtenerCuerpoJson();

    $id = (int)($_GET['id'] ?? ($datos['id'] ?? 0));
    $accion = trim((string)($datos['accion'] ?? ''));

    try {
      switch ($accion) {
        case 'suspender':
          $usuario = $this->servicio->suspender($admin, $id);
          $mensaje = 'Usuario suspendido correctamente.';
          break;

        case 'reactivar':
          $usuario = $this->servicio->reactivar($admin, $id);
          $mensaje = 'Usuario reactivado correctamente.';
          break;

        case 'cambiar_rol':
          $usuario = $this->servicio->cambiarRol($admin, $id, (string)($datos['rol'] ?? ''));
          $mensaje = 'Rol actualizado correctamente.';
          break;

        default:
          $this->responderError('Acción no válida. Use suspender, reactivar o cambiar_rol.', 400);
      }

      $this->responderExito($usuario, 200, $mensaje);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'UsuarioAdminControlador::accion', 'Error interno al gestionar el usuario.');
    }
  }

  public function manejar(): void {
    $metodo = $this->resolverMetodoHttp();

    switch ($metodo) {
      case 'GET':
        $this->index();
        break;

      case 'POST':
      case 'PUT':
        $this->accion();
        break;

      default:
        $this->responderError('Método HTTP no soportado: ' . $metodo, 405);
        break;
    }
  }
}
