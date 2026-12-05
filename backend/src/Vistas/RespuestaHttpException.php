<?php

namespace App\Vistas;

use RuntimeException;

class RespuestaHttpException extends RuntimeException {
  public function __construct(
    private int $codigoHttp,
    private array $cuerpo
  ) {
    parent::__construct((string)($cuerpo['error'] ?? $cuerpo['mensaje'] ?? 'Respuesta HTTP'), $codigoHttp);
  }

  public function getCodigoHttp(): int {
    return $this->codigoHttp;
  }

  public function getCuerpo(): array {
    return $this->cuerpo;
  }
}
