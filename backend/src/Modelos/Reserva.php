<?php

namespace App\Modelos;

/** Entidad de dominio para una reserva de tutoría individual o grupal (RF10). */
class Reserva {
  public function __construct(
    private ?int $id,
    private int $mentorId,
    private int $materiaId,
    private int $disponibilidadId,
    private ?int $espacioId,
    private int $solicitanteId,
    private string $tipo,
    private string $fecha,
    private string $horaInicio,
    private string $horaFin,
    private int $cupoMaximo = 1,
    private string $estado = 'pendiente',
    private ?string $createdAt = null,
    private ?string $updatedAt = null
  ) {}

  public function getId(): ?int {
    return $this->id;
  }

  public function getMentorId(): int {
    return $this->mentorId;
  }

  public function getMateriaId(): int {
    return $this->materiaId;
  }

  public function getDisponibilidadId(): int {
    return $this->disponibilidadId;
  }

  public function getEspacioId(): ?int {
    return $this->espacioId;
  }

  public function getSolicitanteId(): int {
    return $this->solicitanteId;
  }

  public function getTipo(): string {
    return $this->tipo;
  }

  public function getFecha(): string {
    return $this->fecha;
  }

  public function getHoraInicio(): string {
    return $this->horaInicio;
  }

  public function getHoraFin(): string {
    return $this->horaFin;
  }

  public function getCupoMaximo(): int {
    return $this->cupoMaximo;
  }

  public function getEstado(): string {
    return $this->estado;
  }

  public function toArray(): array {
    return [
      'id' => $this->id,
      'mentor_id' => $this->mentorId,
      'materia_id' => $this->materiaId,
      'disponibilidad_id' => $this->disponibilidadId,
      'espacio_id' => $this->espacioId,
      'solicitante_id' => $this->solicitanteId,
      'tipo' => $this->tipo,
      'fecha' => $this->fecha,
      'hora_inicio' => $this->horaInicio,
      'hora_fin' => $this->horaFin,
      'cupo_maximo' => $this->cupoMaximo,
      'estado' => $this->estado,
      'created_at' => $this->createdAt,
      'updated_at' => $this->updatedAt,
    ];
  }

  /** Hidrata la entidad truncando las horas SQL a formato HH:MM. */
  public static function fromArray(array $datos): self {
    return new self(
      isset($datos['id']) ? (int) $datos['id'] : null,
      (int) ($datos['mentor_id'] ?? 0),
      (int) ($datos['materia_id'] ?? 0),
      (int) ($datos['disponibilidad_id'] ?? 0),
      isset($datos['espacio_id']) && $datos['espacio_id'] !== null && $datos['espacio_id'] !== ''
        ? (int) $datos['espacio_id']
        : null,
      (int) ($datos['solicitante_id'] ?? 0),
      (string) ($datos['tipo'] ?? 'individual'),
      (string) ($datos['fecha'] ?? ''),
      substr((string) ($datos['hora_inicio'] ?? ''), 0, 5),
      substr((string) ($datos['hora_fin'] ?? ''), 0, 5),
      (int) ($datos['cupo_maximo'] ?? 1),
      (string) ($datos['estado'] ?? 'pendiente'),
      $datos['created_at'] ?? null,
      $datos['updated_at'] ?? null
    );
  }
}
