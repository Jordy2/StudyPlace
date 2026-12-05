<?php

namespace App\Repositorios;

use App\Contratos\SaludRepositorioInterface;
use PDO;

/** Repositorio PDO mínimo para verificar conectividad de MySQL. */
class SaludRepositorio implements SaludRepositorioInterface {
  public function __construct(private PDO $pdo) {}

  public function verificarConexion(): bool {
    $this->pdo->query('SELECT 1');
    return true;
  }
}
