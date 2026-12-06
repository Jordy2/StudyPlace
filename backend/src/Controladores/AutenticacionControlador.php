<?php

namespace App\Controladores;

use App\Contratos\AutenticacionServicioInterface;
use App\Excepciones\ContrasenaIncorrectaException;
use App\Excepciones\CuentaBloqueadaException;
use App\Excepciones\UsuarioNoExistenteException;
use App\Middleware\AutenticacionMiddleware;
use DomainException;
use InvalidArgumentException;
use Throwable;

/** Controlador REST de registro, login, logout (POST Bearer) y perfil de sesión actual (GET). */
class AutenticacionControlador extends ControladorBase {
  private AutenticacionServicioInterface $authServicio;
  private AutenticacionMiddleware $authMiddleware;

  public function __construct(
    AutenticacionServicioInterface $authServicio,
    AutenticacionMiddleware $authMiddleware
  ) {
    $this->authServicio = $authServicio;
    $this->authMiddleware = $authMiddleware;
  }

  public function registro(): void {
    if ($this->resolverMetodoHttp() !== 'POST') {
      $this->responderError('Método no permitido. Se espera POST.', 405);
    }

    $datos = $this->obtenerCuerpoJson();

    try {
      $usuario = $this->authServicio->registrar($datos);
      $this->responderExito($usuario->toArray(), 201, 'Usuario registrado exitosamente.');
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'AutenticacionControlador::registro', 'Error interno al registrar usuario.');
    }
  }

  public function login(): void {
    if ($this->resolverMetodoHttp() !== 'POST') {
      $this->responderError('Método no permitido. Se espera POST.', 405);
    }

    $datos = $this->obtenerCuerpoJson();
    $correo = $datos['correo'] ?? '';
    $password = $datos['password'] ?? '';

    try {
      $resultado = $this->authServicio->autenticar($correo, $password);
      $this->responderExito($resultado, 200, 'Inicio de sesión exitoso.');
    } catch (UsuarioNoExistenteException $e) {
      $this->responderError($e->getMessage(), 404);
    } catch (ContrasenaIncorrectaException $e) {
      $this->responderError($e->getMessage(), 401);
    } catch (CuentaBloqueadaException $e) {
      $this->responderError($e->getMessage(), 403);
    } catch (DomainException $e) {
      $mensaje = $e->getMessage();
      $codigo = str_contains($mensaje, 'baja') ? 403 : 401;
      $this->responderError($mensaje, $codigo);
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'AutenticacionControlador::login', 'Error interno al iniciar sesión.');
    }
  }

  public function logout(): void {
    if ($this->resolverMetodoHttp() !== 'POST') {
      $this->responderError('Método no permitido. Se espera POST.', 405);
    }

    $token = $this->authMiddleware->extraerToken();

    if ($token === null) {
      $this->responderError('Token de sesión no proporcionado.', 401);
    }

    try {
      $this->authServicio->cerrarSesion($token);
      $this->responderExito(null, 200, 'Sesión cerrada exitosamente.');
    } catch (Throwable $e) {
      $this->manejarExcepcion($e, 'AutenticacionControlador::logout', 'Error interno al cerrar sesión.');
    }
  }

  public function me(): void {
    if ($this->resolverMetodoHttp() !== 'GET') {
      $this->responderError('Método no permitido. Se espera GET.', 405);
    }

    $usuario = $this->authMiddleware->autenticar();
    $this->responderExito(['usuario' => $usuario->toArray()], 200);
  }
}
