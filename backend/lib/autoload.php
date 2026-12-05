<?php

require_once __DIR__ . '/entorno.php';

/**
 * Arranque común del backend: zona horaria explícita, autocarga PSR-4 para App\ y helpers de respuesta.
 */
$zonaHoraria = getenv('APP_TIMEZONE');
date_default_timezone_set($zonaHoraria !== false && trim($zonaHoraria) !== '' ? trim($zonaHoraria) : 'America/Guayaquil');

spl_autoload_register(function (string $clase): void {
  $prefijoConfig = 'App\\Config\\';
  $prefijoSrc = 'App\\';

  if (str_starts_with($clase, $prefijoConfig)) {
    $subclase = substr($clase, strlen($prefijoConfig));
    $archivo = __DIR__ . '/../config/' . str_replace('\\', '/', $subclase) . '.php';
    if (file_exists($archivo)) {
      require_once $archivo;
      return;
    }
  }

  if (str_starts_with($clase, $prefijoSrc)) {
    $subclase = substr($clase, strlen($prefijoSrc));
    $archivo = __DIR__ . '/../src/' . str_replace('\\', '/', $subclase) . '.php';
    if (file_exists($archivo)) {
      require_once $archivo;
    }
  }
});

require_once __DIR__ . '/respuesta.php';
