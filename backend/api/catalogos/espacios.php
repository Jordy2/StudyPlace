<?php
/** Endpoint GET/POST/PUT/DELETE /api/catalogos/espacios.php — Catálogo de espacios (lectura autenticada, escritura admin). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerEspacioControlador();
$controlador->manejar();
