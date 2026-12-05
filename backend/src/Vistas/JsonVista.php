<?php

namespace App\Vistas;

/** Vista JSON encargada de formatear y emitir la envolvente estándar de respuestas de la API. */
class JsonVista {
  public static function formatearExito(mixed $datos = null, ?string $mensaje = null): array {
    $cuerpo = ['exito' => true];

    if ($mensaje !== null) {
      $cuerpo['mensaje'] = $mensaje;
    }

    if ($datos !== null) {
      $cuerpo['datos'] = $datos;
    }

    return $cuerpo;
  }

  public static function formatearError(string $mensaje, mixed $detalles = null): array {
    $cuerpo = [
      'exito' => false,
      'error' => $mensaje,
    ];

    if ($detalles !== null) {
      $cuerpo['detalles'] = $detalles;
    }

    return $cuerpo;
  }

  public static function enviar(array $cuerpo, int $codigo = 200): never {
    if (defined('STUDYPLACE_NO_EXIT') && constant('STUDYPLACE_NO_EXIT') === true) {
      throw new RespuestaHttpException($codigo, $cuerpo);
    }

    if (!headers_sent()) {
      http_response_code($codigo);
      header('Content-Type: application/json; charset=utf-8');
    }

    echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
  }
}
