<?php
/** Endpoint GET/POST/PUT/DELETE /api/disponibilidad/disponibilidad.php — Franjas horarias (rol mentor). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$contenedor->obtenerDisponibilidadControlador()->manejar();
