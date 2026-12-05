<?php

namespace App\Vistas;

use RuntimeException;

/** Excepción de salida controlada usada en modo CLI (STUDYPLACE_NO_EXIT) para probar controladores sin exit(). */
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
