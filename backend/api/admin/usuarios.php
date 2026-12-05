<?php
/** Endpoint GET/POST/PUT /api/admin/usuarios.php — Gestión de usuarios (rol administrador). */

require_once __DIR__ . '/../../lib/cors.php';
require_once __DIR__ . '/../../lib/autoload.php';

use App\Contenedor;

$contenedor = new Contenedor();
$controlador = $contenedor->obtenerUsuarioAdminControlador();
$controlador->manejar();
