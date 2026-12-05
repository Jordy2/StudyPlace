<?php

namespace App\Contratos;

use App\Modelos\Usuario;

/** Contrato del servicio de registro, inicio/cierre de sesión y validación de tokens Bearer (RF1, RF2, RNF10). */
interface AutenticacionServicioInterface {
  public function registrar(array $datos): Usuario;
  public function autenticar(string $correo, string $password): array;
  public function cerrarSesion(string $token): bool;
  public function validarToken(string $token): ?Usuario;
}
