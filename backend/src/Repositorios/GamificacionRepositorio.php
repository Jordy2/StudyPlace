<?php

namespace App\Repositorios;

use App\Contratos\GamificacionRepositorioInterface;
use PDO;

/** Repositorio PDO para reglas de XP e historial idempotente de gamificación. */
class GamificacionRepositorio implements GamificacionRepositorioInterface {
  public function __construct(private PDO $pdo) {
  }

  public function obtenerReglaActiva(string $accion): ?array {
    $st = $this->pdo->prepare(
      "SELECT accion, puntos FROM reglas_puntos WHERE accion = ? AND estado = 'activo'"
    );
    $st->execute([$accion]);
    $fila = $st->fetch(PDO::FETCH_ASSOC);

    return $fila ?: null;
  }

  public function registrarXp(int $usuarioId, string $accion, string $referencia, int $puntos): bool {
    // INSERT IGNORE: si ya existe (usuario, acción, referencia) no inserta nada
    $st = $this->pdo->prepare(
      "INSERT IGNORE INTO historial_xp (usuario_id, accion, referencia, puntos)
       VALUES (?, ?, ?, ?)"
    );
    $st->execute([$usuarioId, $accion, $referencia, $puntos]);

    return $st->rowCount() === 1;
  }

  public function obtenerXpTotal(int $usuarioId): int {
    $st = $this->pdo->prepare(
      "SELECT COALESCE(SUM(puntos), 0) FROM historial_xp WHERE usuario_id = ?"
    );
    $st->execute([$usuarioId]);

    return (int) $st->fetchColumn();
  }

  public function obtenerHistorialPorUsuario(int $usuarioId, int $limite = 50): array {
    $limite = max(1, min($limite, 200));
    $st = $this->pdo->prepare(
      "SELECT h.id, h.accion, COALESCE(r.descripcion, h.accion) AS descripcion,
              h.referencia, h.puntos, h.created_at
       FROM historial_xp h
       LEFT JOIN reglas_puntos r ON r.accion = h.accion
       WHERE h.usuario_id = :usuario_id
       ORDER BY h.created_at DESC, h.id DESC
       LIMIT :limite"
    );
    $st->bindValue(':usuario_id', $usuarioId, PDO::PARAM_INT);
    $st->bindValue(':limite', $limite, PDO::PARAM_INT);
    $st->execute();

    return $st->fetchAll(PDO::FETCH_ASSOC);
  }

  public function listarReglasActivas(): array {
    $st = $this->pdo->query(
      "SELECT accion, descripcion, puntos
       FROM reglas_puntos
       WHERE estado = 'activo'
       ORDER BY puntos DESC, id ASC"
    );

    return $st->fetchAll(PDO::FETCH_ASSOC);
  }
}
