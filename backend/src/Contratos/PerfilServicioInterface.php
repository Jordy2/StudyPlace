<?php

namespace App\Contratos;

/** Contrato de consulta y actualización del perfil académico y materias dominadas (RF5). */
interface PerfilServicioInterface {
  /**
   * Obtiene los datos del perfil de un usuario, incluyendo materias si es mentor.
   *
   * @param int $usuarioId
   * @return array
   */
  public function obtenerPerfil(int $usuarioId): array;

  /**
   * Actualiza los datos personales, académicos y materias dominadas de un usuario.
   *
   * @param int $usuarioId
   * @param array $datos
   * @return array
   */
  public function actualizarPerfil(int $usuarioId, array $datos): array;
}
