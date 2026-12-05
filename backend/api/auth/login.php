<?php
/** Endpoint POST /api/auth/login.php — Autenticación y emisión de token Bearer. */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerAutenticacionControlador();
$controlador->login();
