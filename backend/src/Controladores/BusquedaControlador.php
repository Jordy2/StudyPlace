<?php

namespace App\Controladores;

use App\Contratos\DisponibilidadServicioInterface;
use App\Middleware\AutenticacionMiddleware;
use InvalidArgumentException;
use Throwable;

class BusquedaControlador {
  public function __construct(
    private DisponibilidadServicioInterface $servicio,
    private AutenticacionMiddleware $authMiddleware
  ) {}

  public function manejar(): void {
    if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
      respuestaError('Método no permitido. Se espera GET.', 405);
    }

    $this->authMiddleware->autenticar();

    try {
      $materiaId = isset($_GET['materia_id']) && $_GET['materia_id'] !== '' ? (int)$_GET['materia_id'] : null;
      $dia = isset($_GET['dia']) && $_GET['dia'] !== '' ? (string)$_GET['dia'] : null;
      $resultado = $this->servicio->buscarMentores($materiaId, $dia);

      $agrupados = [];
      foreach ($resultado as $fila) {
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
          'hora_inicio' => substr($fila['hora_inicio'], 0, 5),
          'hora_fin' => substr($fila['hora_fin'], 0, 5),
        ];
      }

      foreach ($agrupados as &$mentor) {
        $mentor['materias'] = array_values($mentor['materias']);
        $mentor['horarios'] = array_values($mentor['horarios']);
      }
      unset($mentor);

      respuestaJson(true, array_values($agrupados), 200);
    } catch (InvalidArgumentException $e) {
      respuestaError($e->getMessage(), 400);
    } catch (Throwable $e) {
      error_log('[StudyPlace][BusquedaControlador] ' . $e->getMessage());
      respuestaError('Error interno al buscar mentores.', 500);
    }
  }
}
