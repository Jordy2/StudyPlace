<?php

require_once __DIR__ . '/../lib/cors.php';
require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;

try {
  $contenedor = new Contenedor();
  $pdo = $contenedor->obtenerConexion();

  $pdo->query('SELECT 1');

  respuestaJson(true, [
    'estado' => 'ok',
    'db' => 'conectada',
  ], 200, 'Servicio operativo');
} catch (Throwable $e) {
  // Devolver 503 (Service Unavailable) para que el cliente pueda reintentar o degradar de forma controlada.
  respuestaError('Servicio temporalmente no disponible: fallo de conexión con la base de datos.', 503);
}
