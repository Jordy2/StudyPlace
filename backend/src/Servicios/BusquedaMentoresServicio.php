<?php

namespace App\Servicios;

use App\Contratos\BusquedaMentoresServicioInterface;
use App\Contratos\DisponibilidadRepositorioInterface;
use App\Contratos\MateriaRepositorioInterface;
use InvalidArgumentException;

/**
 * Servicio de búsqueda y agrupación de mentores activos por materia dominada y disponibilidad (RF9).
 */
class BusquedaMentoresServicio implements BusquedaMentoresServicioInterface {
  private const DIAS_VALIDOS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

  public function __construct(
    private DisponibilidadRepositorioInterface $disponibilidadRepo,
    private MateriaRepositorioInterface $materiaRepo
  ) {}

  public function buscarMentores(?int $materiaId, ?string $dia): array {
    if ($materiaId !== null && $this->materiaRepo->buscarPorId($materiaId) === null) {
      throw new InvalidArgumentException('La materia seleccionada no existe.');
    }

    $diaNormalizado = $dia === null ? null : strtolower(trim($dia));
    if ($diaNormalizado !== null && $diaNormalizado !== '' && !in_array($diaNormalizado, self::DIAS_VALIDOS, true)) {
      throw new InvalidArgumentException('El día seleccionado no es válido.');
    }

    $filas = $this->disponibilidadRepo->buscarMentores(
      $materiaId,
      $diaNormalizado === '' ? null : $diaNormalizado
    );

    return $this->agruparPorMentor($filas);
  }

  private function agruparPorMentor(array $filas): array {
    $agrupados = [];

    foreach ($filas as $fila) {
      $id = (int)$fila['id'];
      if (!isset($agrupados[$id])) {
        $agrupados[$id] = [
          'id' => $id,
          'nombre' => $fila['nombre'],
          'semestre' => $fila['semestre'],
          'materias' => [],
          'horarios' => [],
        ];
      }

      $materiaId = (int)$fila['materia_id'];
      $agrupados[$id]['materias'][$materiaId] = [
        'id' => $materiaId,
        'codigo' => $fila['materia_codigo'],
        'nombre' => $fila['materia_nombre'],
      ];

      $disponibilidadId = (int)$fila['disponibilidad_id'];
      $agrupados[$id]['horarios'][$disponibilidadId] = [
        'id' => $disponibilidadId,
        'dia_semana' => $fila['dia_semana'],
        'hora_inicio' => substr((string)$fila['hora_inicio'], 0, 5),
        'hora_fin' => substr((string)$fila['hora_fin'], 0, 5),
      ];
    }

    foreach ($agrupados as &$mentor) {
      $mentor['materias'] = array_values($mentor['materias']);
      $mentor['horarios'] = array_values($mentor['horarios']);
    }
    unset($mentor);

    return array_values($agrupados);
  }
}
