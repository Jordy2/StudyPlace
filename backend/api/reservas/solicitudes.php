<?php
/** Endpoint GET/POST /api/reservas/solicitudes.php — Gestión de solicitudes de tutoría por el mentor (aceptar/rechazar). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$contenedor->obtenerSolicitudControlador()->manejar();
