<?php
/** Endpoint POST /api/auth/registro.php — Registro público de estudiantes y mentores. */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerAutenticacionControlador();
$controlador->registro();
