<?php

namespace App\Servicios;

use App\Contratos\EspacioRepositorioInterface;
use App\Contratos\EspacioServicioInterface;
use App\Modelos\Espacio;
use InvalidArgumentException;

/**
 * Servicio de administración de aulas físicas y salas virtuales (RF8).
 */
class EspacioServicio implements EspacioServicioInterface {
  private EspacioRepositorioInterface $espacioRepo;

  public function __construct(EspacioRepositorioInterface $espacioRepo) {
    $this->espacioRepo = $espacioRepo;
  }

  public function listar(?string $tipo = null, bool $soloActivos = true): array {
    $estado = $soloActivos ? 'activo' : null;
    return $this->espacioRepo->obtenerTodos($tipo, $estado);
  }

  public function obtenerPorId(int $id): Espacio {
    $espacio = $this->espacioRepo->buscarPorId($id);
    if ($espacio === null) {
      throw new InvalidArgumentException('El espacio solicitado no existe.');
    }
    return $espacio;
  }

  public function crear(array $datos): Espacio {
    $espacio = $this->normalizarYValidar($datos);
    return $this->espacioRepo->crear($espacio);
  }

  public function actualizar(int $id, array $datos): Espacio {
    $espacioExistente = $this->obtenerPorId($id);
    $espacioActualizado = $this->normalizarYValidar($datos, $espacioExistente);

    $this->espacioRepo->actualizar($espacioActualizado);
    return $this->obtenerPorId($id);
  }

  public function eliminar(int $id): bool {
    $this->obtenerPorId($id);
    return $this->espacioRepo->eliminar($id, true);
  }

  private function normalizarYValidar(array $datos, ?Espacio $existente = null): Espacio {
    $nombre = trim((string)($datos['nombre'] ?? ($existente?->getNombre() ?? '')));
    $tipo = trim((string)($datos['tipo'] ?? ($existente?->getTipo() ?? '')));
    $estadoDefecto = $existente?->getEstado() ?? 'activo';
    $estado = isset($datos['estado']) && in_array($datos['estado'], ['activo', 'inactivo'], true)
      ? $datos['estado']
      : $estadoDefecto;

    if ($nombre === '' || mb_strlen($nombre) < 3 || mb_strlen($nombre) > 100) {
      throw new InvalidArgumentException('El nombre del espacio debe tener entre 3 y 100 caracteres.');
    }

    if (!in_array($tipo, ['fisico', 'virtual'], true)) {
      throw new InvalidArgumentException('El tipo de espacio debe ser "fisico" o "virtual".');
    }

    $capacidad = null;
    $ubicacion = null;
    $enlaceVirtual = null;

    if ($tipo === 'fisico') {
      $capRaw = $datos['capacidad'] ?? $existente?->getCapacidad();
      $capVal = ($capRaw !== null && $capRaw !== '')
        ? filter_var($capRaw, FILTER_VALIDATE_INT)
        : false;
      if ($capVal === false || $capVal <= 0 || $capVal > 500) {
        throw new InvalidArgumentException('Para aulas físicas la capacidad debe ser un número entero mayor a cero (entre 1 y 500).');
      }
      $capacidad = $capVal;
      $ubicacion = array_key_exists('ubicacion', $datos)
        ? (trim((string)($datos['ubicacion'] ?? '')) !== '' ? trim((string)$datos['ubicacion']) : null)
        : $existente?->getUbicacion();

      if ($ubicacion !== null && mb_strlen($ubicacion) > 255) {
        throw new InvalidArgumentException('La ubicación física no puede exceder los 255 caracteres.');
      }
    } else {
      $enlaceVirtual = $this->validarEnlaceVirtual(
        (string)($datos['enlace_virtual'] ?? $existente?->getEnlaceVirtual() ?? '')
      );
    }

    return new Espacio(
      $existente?->getId(),
      $nombre,
      $tipo,
      $capacidad,
      $ubicacion,
      $enlaceVirtual,
      $estado
    );
  }

  private function validarEnlaceVirtual(string $url): string {
    $urlLimpia = trim($url);
    if ($urlLimpia === '' || mb_strlen($urlLimpia) > 255 || !filter_var($urlLimpia, FILTER_VALIDATE_URL)) {
      throw new InvalidArgumentException('Para salas virtuales se debe proporcionar un enlace URL válido.');
    }

    $esquema = strtolower((string)parse_url($urlLimpia, PHP_URL_SCHEME));
    $host = trim((string)parse_url($urlLimpia, PHP_URL_HOST));

    // Solo se permiten enlaces web http/https para evitar esquemas ejecutables (p. ej. javascript://).
    if (!in_array($esquema, ['http', 'https'], true) || $host === '') {
      throw new InvalidArgumentException('El enlace virtual debe usar el protocolo http o https.');
    }

    return $urlLimpia;
  }
}
