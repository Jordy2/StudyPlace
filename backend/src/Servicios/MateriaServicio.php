<?php

namespace App\Servicios;

use App\Contratos\MateriaRepositorioInterface;
use App\Contratos\MateriaServicioInterface;
use App\Modelos\Materia;
use InvalidArgumentException;

/**
 * Servicio de administración del catálogo de materias con código único (RF6).
 */
class MateriaServicio implements MateriaServicioInterface {
  private MateriaRepositorioInterface $materiaRepo;

  public function __construct(MateriaRepositorioInterface $materiaRepo) {
    $this->materiaRepo = $materiaRepo;
  }

  public function listar(bool $soloActivas = true): array {
    $estado = $soloActivas ? 'activo' : null;
    return $this->materiaRepo->obtenerTodas($estado);
  }

  public function obtenerPorId(int $id): Materia {
    $materia = $this->materiaRepo->buscarPorId($id);
    if ($materia === null) {
      throw new InvalidArgumentException('La materia solicitada no existe.');
    }
    return $materia;
  }

  public function crear(array $datos): Materia {
    $materia = $this->normalizarYValidar($datos);
    return $this->materiaRepo->crear($materia);
  }

  public function actualizar(int $id, array $datos): Materia {
    $materiaExistente = $this->obtenerPorId($id);
    $materiaActualizada = $this->normalizarYValidar($datos, $materiaExistente, $id);

    $this->materiaRepo->actualizar($materiaActualizada);
    return $this->obtenerPorId($id);
  }

  public function eliminar(int $id): bool {
    $this->obtenerPorId($id);
    return $this->materiaRepo->eliminar($id, true);
  }

  private function normalizarYValidar(array $datos, ?Materia $existente = null, ?int $excluirId = null): Materia {
    $codigo = strtoupper(trim((string)($datos['codigo'] ?? ($existente?->getCodigo() ?? ''))));
    $nombre = trim((string)($datos['nombre'] ?? ($existente?->getNombre() ?? '')));
    $descripcion = array_key_exists('descripcion', $datos)
      ? (trim((string)($datos['descripcion'] ?? '')) !== '' ? trim((string)$datos['descripcion']) : null)
      : $existente?->getDescripcion();
    $estadoDefecto = $existente?->getEstado() ?? 'activo';
    $estado = isset($datos['estado']) && in_array($datos['estado'], ['activo', 'inactivo'], true)
      ? $datos['estado']
      : $estadoDefecto;

    if ($codigo === '') {
      throw new InvalidArgumentException('El código de materia es obligatorio.');
    }

    if (!preg_match('/^[A-Z0-9_\-]{2,30}$/i', $codigo)) {
      throw new InvalidArgumentException('El código debe ser alfanumérico (2-30 caracteres, guiones o guiones bajos).');
    }

    if ($this->materiaRepo->existeCodigo($codigo, $excluirId)) {
      throw new InvalidArgumentException('El código de materia ya se encuentra registrado.');
    }

    if ($nombre === '' || mb_strlen($nombre) < 3 || mb_strlen($nombre) > 150) {
      throw new InvalidArgumentException('El nombre de la materia debe tener entre 3 y 150 caracteres.');
    }

    return new Materia(
      $existente?->getId(),
      $codigo,
      $nombre,
      $descripcion,
      $estado
    );
  }
}
