<?php

namespace App\Middleware;

use App\Contratos\AutenticacionServicioInterface;
use App\Modelos\Usuario;

/**
 * Middleware de autenticación y autorización por rol basado en token Bearer (RF4, RNF1, RNF10).
 */
class AutenticacionMiddleware {
  private AutenticacionServicioInterface $authServicio;

  public function __construct(AutenticacionServicioInterface $authServicio) {
    $this->authServicio = $authServicio;
  }

  /**
   * Extrae el token Bearer desde las cabeceras HTTP soportadas por Apache/CGI.
   */
  public function extraerToken(): ?string {
    $cabecera = null;

    // Apache mod_rewrite puede mover Authorization a REDIRECT_HTTP_AUTHORIZATION.
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
      $cabecera = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
      $cabecera = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (function_exists('getallheaders')) {
      $headers = getallheaders();
      $cabecera = $headers['Authorization'] ?? $headers['authorization'] ?? null;
    }

    if ($cabecera === null) {
      return null;
    }

    if (preg_match('/Bearer\s+(\S+)/i', $cabecera, $coincidencias)) {
      return $coincidencias[1];
    }

    return null;
  }

  /**
   * Valida la presencia y vigencia del token Bearer; termina con HTTP 401 si es inválido.
   */
  public function autenticar(): Usuario {
    $token = $this->extraerToken();

    if ($token === null) {
      respuestaError('No autenticado. Token de sesión requerido.', 401);
    }

    $usuario = $this->authServicio->validarToken($token);

    if ($usuario === null) {
      respuestaError('Sesión inválida o expirada.', 401);
    }

    return $usuario;
  }

  /**
   * Verifica autenticación y pertenencia a los roles permitidos; termina con HTTP 403 si no coincide.
   *
   * @param array<string>|string $rolesPermitidos
   */
  public function verificarRol(array|string $rolesPermitidos): Usuario {
    $usuario = $this->autenticar();
    $roles = is_array($rolesPermitidos) ? $rolesPermitidos : [$rolesPermitidos];

    if (!$usuario->tieneRol($roles)) {
      respuestaError('Acceso denegado: permisos insuficientes.', 403);
    }

    return $usuario;
  }
}
