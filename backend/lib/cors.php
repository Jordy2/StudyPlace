<?php

require_once __DIR__ . '/entorno.php';

/**
 * Política CORS por lista blanca de orígenes (CORS_ORIGINS / localhost / mismo host / GitHub Pages) para arquitectura desacoplada (RNF6).
 */
$origen = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
$envOrigenes = getenv('CORS_ORIGINS');
$origenesPermitidos = $envOrigenes !== false && trim($envOrigenes) !== ''
  ? array_map(static fn (string $item): string => rtrim(trim($item), '/'), explode(',', $envOrigenes))
  : ['https://jordy2.github.io', 'http://localhost', 'http://127.0.0.1'];

$hostActual = trim((string)($_SERVER['HTTP_HOST'] ?? ''));
$esMismoHost = $origen !== '' && $hostActual !== '' &&
  preg_match('#^https?://' . preg_quote($hostActual, '#') . '$#i', $origen) === 1;
$esLocalhost = $origen !== '' && preg_match('/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i', $origen) === 1;
$origenAutorizado = $origen !== '' && ($esLocalhost || $esMismoHost || in_array(rtrim($origen, '/'), $origenesPermitidos, true));

header('Vary: Origin');
if ($origenAutorizado) {
  header("Access-Control-Allow-Origin: {$origen}");
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Max-Age: 86400');

if (isset($_SERVER['REQUEST_METHOD']) && strtoupper($_SERVER['REQUEST_METHOD']) === 'OPTIONS') {
  http_response_code($origen !== '' && !$origenAutorizado ? 403 : 204);
  exit;
}
