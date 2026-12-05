<?php

/** Funciones globales de compatibilidad para emitir respuestas JSON mediante App\Vistas\JsonVista. */
use App\Vistas\JsonVista;

if (!function_exists('respuestaJson')) {
  function respuestaJson(bool $exito, mixed $datos = null, int $codigo = 200, ?string $mensaje = null): never {
    $cuerpo = $exito
      ? JsonVista::formatearExito($datos, $mensaje)
      : JsonVista::formatearError((string)($mensaje ?? 'Error en la solicitud.'), $datos);

    JsonVista::enviar($cuerpo, $codigo);
  }
}

if (!function_exists('respuestaError')) {
  function respuestaError(string $mensaje, int $codigo = 400, mixed $detalles = null): never {
    JsonVista::enviar(JsonVista::formatearError($mensaje, $detalles), $codigo);
  }
}
