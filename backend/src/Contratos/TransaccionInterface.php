<?php

namespace App\Contratos;

interface TransaccionInterface {
  public function iniciarTransaccion(): void;

  public function confirmarTransaccion(): void;

  public function revertirTransaccion(): void;
}
