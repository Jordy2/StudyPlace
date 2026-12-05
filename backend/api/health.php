<?php
/** Endpoint GET /api/health.php — Diagnóstico de salud de la API y base de datos. */

require_once __DIR__ . '/../lib/cors.php';
require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$contenedor->obtenerSaludControlador()->manejar();
