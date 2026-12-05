<?php

namespace App\Controladores;

use App\Vistas\RespuestaHttpException;
use DomainException;
use InvalidArgumentException;
use OutOfBoundsException;
use Throwable;

abstract class ControladorBase {
  protected function obtenerCuerpoJson(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
      return !empty($_POST) ? $_POST : [];
    }

    $datos = json_decode($raw, true);
    if (!is_array($datos)) {
      return !empty($_POST) ? $_POST : [];
    }

    return $datos;
  }

  protected function resolverMetodoHttp(bool $permitirOverride = false): string {
    $metodo = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

    if ($permitirOverride && $metodo === 'POST') {
      $body = $this->obtenerCuerpoJson();
      if (isset($body['_method'])) {
        return strtoupper((string)$body['_method']);
      }
      if (isset($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
        return strtoupper((string)$_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']);
      }
    }

    return $metodo;
  }

  protected function responderExito(mixed $datos = null, int $codigo = 200, ?string $mensaje = null): never {
    respuestaJson(true, $datos, $codigo, $mensaje);
  }

  protected function responderError(string $mensaje, int $codigo = 400, mixed $detalles = null): never {
    respuestaError($mensaje, $codigo, $detalles);
  }

  protected function manejarExcepcion(
    Throwable $e,
    string $contexto,
    string $mensaje500,
    int $codigoDomain = 403
  ): never {
    if ($e instanceof RespuestaHttpException) {
      throw $e;
    }

    if ($e instanceof OutOfBoundsException) {
      $this->responderError($e->getMessage(), 404);
    }

    if ($e instanceof InvalidArgumentException) {
      $this->responderError($e->getMessage(), 400);
    }

    if ($e instanceof DomainException) {
      $this->responderError($e->getMessage(), $codigoDomain);
    }

    error_log("[StudyPlace][{$contexto}] " . $e->getMessage());
    $this->responderError($mensaje500, 500);
  }
}
