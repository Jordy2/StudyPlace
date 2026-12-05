<?php

namespace App\Validadores;

use App\Contratos\MateriaRepositorioInterface;
use App\Contratos\MentorMateriaRepositorioInterface;
use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

class ValidadorMateriaMentor implements ValidadorReservaInterface {
  public function __construct(
    private MateriaRepositorioInterface $materiaRepo,
    private MentorMateriaRepositorioInterface $mentorMateriaRepo
  ) {}

  public function soporta(string $fase): bool {
    return $fase === 'crear_transaccion';
  }

  public function validar(array $contexto): void {
    $materiaId = (int) ($contexto['materia_id'] ?? 0);
    $mentorId = (int) ($contexto['mentor_id'] ?? 0);

    $materia = $this->materiaRepo->buscarPorId($materiaId);
    if (!$materia || !$materia->esActivo()) {
      throw new InvalidArgumentException('La materia seleccionada no existe o está inactiva.');
    }

    $materiasMentor = $this->mentorMateriaRepo->obtenerIdsMateriasPorMentor($mentorId);
    if (!in_array($materiaId, $materiasMentor, true)) {
      throw new InvalidArgumentException('El mentor seleccionado no imparte la materia indicada.');
    }
  }
}
