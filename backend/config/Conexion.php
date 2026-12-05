<?php

namespace App\Config;

use PDO;
use PDOException;
use RuntimeException;

/**
 * Gestor de conexión PDO única por proceso con modo estricto de excepciones y zona horaria sincronizada.
 */
class Conexion {
  private static ?PDO $instancia = null;

  public static function obtenerConexion(?array $config = null): PDO {
    if (self::$instancia === null) {
      if ($config === null) {
        $config = require __DIR__ . '/database.php';
      }

      $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        $config['host'],
        $config['port'],
        $config['dbname'],
        $config['charset']
      );

      $opciones = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
      ];

      try {
        self::$instancia = new PDO($dsn, $config['user'], $config['password'], $opciones);
        $offset = date('P');
        if (preg_match('/^[+-]\d{2}:\d{2}$/', $offset) === 1) {
          self::$instancia->exec("SET time_zone = '{$offset}'");
        }
      } catch (PDOException $e) {
        error_log('[StudyPlace][Conexion] ' . $e->getMessage());
        throw new RuntimeException('No se pudo establecer conexión con la base de datos.', (int)$e->getCode(), $e);
      }
    }

    return self::$instancia;
  }

  public static function resetearConexion(): void {
    self::$instancia = null;
  }
}
