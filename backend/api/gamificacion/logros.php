<?php
/** Endpoint GET /api/gamificacion/logros.php — Nivel, XP e historial del usuario autenticado. */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$contenedor->obtenerGamificacionControlador()->manejar();
