<?php
/** Endpoint POST /api/auth/logout.php — Invalidación del token Bearer de sesión. */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerAutenticacionControlador();
$controlador->logout();
