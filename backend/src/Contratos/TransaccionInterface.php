<?php

namespace App\Contratos;

/** Contrato para control de transacciones de base de datos. */
interface TransaccionInterface {
  public function iniciarTransaccion(): void;

  public function confirmarTransaccion(): void;

  public function revertirTransaccion(): void;
}
