<?php

/**
 * Cargador ligero de variables de entorno desde archivo .env (backend/.env o raíz del proyecto).
 * Las variables ya definidas en el entorno del sistema tienen prioridad sobre el archivo.
 */
if (!defined('STUDYPLACE_ENV_CARGADO')) {
  define('STUDYPLACE_ENV_CARGADO', true);

  $rutasEnv = [
    dirname(__DIR__) . '/.env',
    dirname(__DIR__, 2) . '/.env',
  ];

  foreach ($rutasEnv as $rutaEnv) {
    if (!is_file($rutaEnv) || !is_readable($rutaEnv)) {
      continue;
    }

    $lineas = file($rutaEnv, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lineas === false) {
      break;
    }

    foreach ($lineas as $linea) {
      $limpia = trim($linea);
      if ($limpia === '' || str_starts_with($limpia, '#') || !str_contains($limpia, '=')) {
        continue;
      }

      [$clave, $valor] = explode('=', $limpia, 2);
      $clave = trim($clave);
      if ($clave === '' || getenv($clave) !== false) {
        continue;
      }

      $valor = trim($valor);
      if (
        (str_starts_with($valor, '"') && str_ends_with($valor, '"')) ||
        (str_starts_with($valor, "'") && str_ends_with($valor, "'"))
      ) {
        $valor = substr($valor, 1, -1);
      }

      putenv("{$clave}={$valor}");
      $_ENV[$clave] = $valor;
    }

    break;
  }
}
