<?php
/** Endpoint GET /api/auth/me.php — Datos del usuario autenticado por token Bearer. */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerAutenticacionControlador();
$controlador->me();
