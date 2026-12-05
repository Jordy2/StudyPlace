<?php

require_once __DIR__ . '/../lib/cors.php';
require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;

try {
  $contenedor = new Contenedor();
  $pdo = $contenedor->obtenerConexion();

  $stmt = $pdo->query('SELECT VERSION() AS version');
  $versionDb = $stmt->fetchColumn();

  respuestaJson(true, [
    'estado' => 'ok',
    'db' => 'conectada',
    'version_db' => $versionDb,
    'php' => PHP_VERSION,
  ], 200, 'Servicio operativo');
} catch (Throwable $e) {
  // Devolver 503 (Service Unavailable) para que el cliente pueda reintentar o degradar de forma controlada.
  respuestaError('Servicio temporalmente no disponible: fallo de conexión con la base de datos.', 503);
}
