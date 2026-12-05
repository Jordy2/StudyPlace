<?php
/** Endpoint GET/POST/DELETE /api/reservas/reservas.php — Gestión de reservas de tutorías (estudiante/mentor). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$contenedor->obtenerReservaControlador()->manejar();
