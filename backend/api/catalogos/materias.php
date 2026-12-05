<?php
/** Endpoint GET/POST/PUT/DELETE /api/catalogos/materias.php — Catálogo de materias (lectura autenticada, escritura admin). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerMateriaControlador();
$controlador->manejar();
