<?php

namespace App\Contratos;

use App\Modelos\TokenSesion;

/** Contrato de persistencia para tokens Bearer de sesión (RNF10). */
interface TokenRepositorioInterface {
  public function crearToken(int $usuarioId, string $token, string $expiraEn): bool;
  public function buscarToken(string $token): ?TokenSesion;
  public function eliminarToken(string $token): bool;
  public function eliminarTokensDeUsuario(int $usuarioId): bool;
  public function eliminarTokensExpiradosDeUsuario(int $usuarioId): bool;
}
