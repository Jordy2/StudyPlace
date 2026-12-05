<?php

namespace App\Validadores;

use App\Contratos\EspacioRepositorioInterface;
use App\Contratos\ReservaLecturaRepositorioInterface;
use App\Contratos\ValidadorReservaInterface;
use InvalidArgumentException;

class ValidadorEspacioReserva implements ValidadorReservaInterface {
  public function __construct(
    private EspacioRepositorioInterface $espacioRepo,
    private ReservaLecturaRepositorioInterface $reservaRepo
  ) {}

  public function soporta(string $fase): bool {
    return $fase === 'crear_transaccion';
  }

  public function validar(array $contexto): void {
    $espacioId = $contexto['espacio_id'] ?? null;
    if ($espacioId === null) {
      return;
    }

    $espacio = $this->espacioRepo->buscarPorId((int) $espacioId);
    if (!$espacio || !$espacio->esActivo()) {
      throw new InvalidArgumentException('El espacio seleccionado no existe o está inactivo.');
    }

    $cupo = (int) ($contexto['cupo_maximo'] ?? 1);
    if ($espacio->esFisico()) {
      $capacidad = (int) ($espacio->getCapacidad() ?? 0);
      if ($cupo > $capacidad) {
        throw new InvalidArgumentException(
          "El cupo solicitado ({$cupo}) supera la capacidad del espacio ({$capacidad})."
        );
      }

      if ($this->reservaRepo->existeChoqueEspacio(
        (int) $espacioId,
        (string) $contexto['fecha'],
        (string) $contexto['hora_inicio'],
        (string) $contexto['hora_fin']
      )) {
        throw new InvalidArgumentException('El espacio físico ya está reservado en ese horario.');
      }
    }
  }
}
