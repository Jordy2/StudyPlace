<?php

namespace App\Contratos;

use App\Modelos\Usuario;

/** Contrato de administración de cuentas de usuario y trazabilidad administrativa (RF17, RF19). */
interface GestionUsuariosServicioInterface {
  public function listar(array $filtros = []): array;
  public function suspender(Usuario $admin, int $idUsuario): array;
  public function reactivar(Usuario $admin, int $idUsuario): array;
  public function cambiarRol(Usuario $admin, int $idUsuario, string $nuevoRol): array;
}
