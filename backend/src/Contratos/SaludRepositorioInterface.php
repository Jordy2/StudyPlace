<?php

namespace App\Contratos;

/** Contrato de verificación de conectividad con la base de datos. */
interface SaludRepositorioInterface {
  public function verificarConexion(): bool;
}
