<?php
/** Endpoint GET /api/admin/auditoria.php — Consulta de auditoría (rol administrador). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerAuditoriaControlador();
$controlador->manejar();
