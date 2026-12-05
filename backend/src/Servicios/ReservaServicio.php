<?php

namespace App\Servicios;

use App\Contratos\GamificacionServicioInterface;
use App\Contratos\ReservaRepositorioInterface;
use App\Contratos\ReservaServicioInterface;
use App\Contratos\ValidadorReservaInterface;
use App\Modelos\Reserva;
use InvalidArgumentException;
use PDOException;
use Throwable;

/**
 * Servicio de reservas individuales y grupales con concurrencia controlada por bloqueos y validadores (RF10, RF11, RNF3).
 */
class ReservaServicio implements ReservaServicioInterface {
  /** @param ValidadorReservaInterface[] $validadores */
  public function __construct(
    private ReservaRepositorioInterface $reservaRepo,
    private array $validadores = [],
    private ?GamificacionServicioInterface $gamificacionServicio = null
  ) {}

  private function obtenerDiaSemana(string $fecha): string {
    $dias = [
      'Monday' => 'lunes',
      'Tuesday' => 'martes',
      'Wednesday' => 'miercoles',
      'Thursday' => 'jueves',
      'Friday' => 'viernes',
      'Saturday' => 'sabado',
      'Sunday' => 'domingo',
    ];

    $fechaObj = \DateTime::createFromFormat('!Y-m-d', $fecha);
    if (!$fechaObj || $fechaObj->format('Y-m-d') !== $fecha) {
      throw new InvalidArgumentException('La fecha no es válida.');
    }

    return $dias[$fechaObj->format('l')];
  }

  private function ejecutarValidadores(string $fase, array $contexto): void {
    $contexto['fase'] = $fase;
    foreach ($this->validadores as $validador) {
      if ($validador->soporta($fase)) {
        $validador->validar($contexto);
      }
    }
  }

  /**
   * Registra una reserva validando formato previo y reglas transaccionales bajo bloqueo de disponibilidad, espacio y usuarios.
   *
   * @param array<string, mixed> $datos
   * @return array<string, mixed>
   * @throws InvalidArgumentException Si fallan las reglas de negocio o existe choque/sobrecupo.
   */
  public function crearReserva(int $estudianteId, array $datos): array {
    if ($estudianteId <= 0) {
      throw new InvalidArgumentException('El identificador de estudiante no es válido.');
    }

    $disponibilidadId = (int) ($datos['disponibilidad_id'] ?? 0);
    $materiaId = (int) ($datos['materia_id'] ?? 0);
    $fecha = trim((string) ($datos['fecha'] ?? ''));
    $inicio = trim((string) ($datos['hora_inicio'] ?? ''));
    $fin = trim((string) ($datos['hora_fin'] ?? ''));
    $tipo = trim((string) ($datos['tipo'] ?? 'individual'));
    $cupo = (int) ($datos['cupo_maximo'] ?? ($tipo === 'individual' ? 1 : 0));
    $espacioRaw = $datos['espacio_id'] ?? null;
    $espacioId = ($espacioRaw !== null && $espacioRaw !== '') ? (int) $espacioRaw : null;

    if ($espacioId !== null && $espacioId <= 0) {
      throw new InvalidArgumentException('El espacio seleccionado no es válido.');
    }

    $inicio = preg_replace('/^(\d{2}:\d{2}):00$/', '$1', $inicio) ?? $inicio;
    $fin = preg_replace('/^(\d{2}:\d{2}):00$/', '$1', $fin) ?? $fin;

    $this->ejecutarValidadores('crear_datos', [
      'estudiante_id' => $estudianteId,
      'disponibilidad_id' => $disponibilidadId,
      'materia_id' => $materiaId,
      'espacio_id' => $espacioId,
      'fecha' => $fecha,
      'hora_inicio' => $inicio,
      'hora_fin' => $fin,
      'tipo' => $tipo,
      'cupo_maximo' => $cupo,
    ]);

    $dia = $this->obtenerDiaSemana($fecha);

    $resultado = $this->ejecutarConReintentos(function () use (
      $disponibilidadId,
      $espacioId,
      $estudianteId,
      $materiaId,
      $dia,
      $fecha,
      $inicio,
      $fin,
      $tipo,
      $cupo
    ): array {
      $disponibilidad = $this->reservaRepo->bloquearDisponibilidad($disponibilidadId);
      if (!$disponibilidad) {
        throw new InvalidArgumentException('La disponibilidad no existe o está inactiva.');
      }

      if ($espacioId !== null && $this->reservaRepo->bloquearEspacio($espacioId) === null) {
        throw new InvalidArgumentException('El espacio seleccionado no existe o está inactivo.');
      }

      $mentorId = (int) $disponibilidad['mentor_id'];
      $this->reservaRepo->bloquearUsuarios([$mentorId, $estudianteId]);

      $this->ejecutarValidadores('crear_transaccion', [
        'disponibilidad' => $disponibilidad,
        'mentor_id' => $mentorId,
        'estudiante_id' => $estudianteId,
        'materia_id' => $materiaId,
        'espacio_id' => $espacioId,
        'dia_semana' => $dia,
        'fecha' => $fecha,
        'hora_inicio' => $inicio,
        'hora_fin' => $fin,
        'tipo' => $tipo,
        'cupo_maximo' => $cupo,
      ]);

      $reserva = new Reserva(
        null,
        $mentorId,
        $materiaId,
        $disponibilidadId,
        $espacioId,
        $estudianteId,
        $tipo,
        $fecha,
        $inicio,
        $fin,
        $cupo,
        'pendiente'
      );

      $nuevaReserva = $this->reservaRepo->crear($reserva);
      $this->reservaRepo->agregarParticipante((int) $nuevaReserva->getId(), $estudianteId);

      $resultado = $nuevaReserva->toArray();
      $resultado['participantes'] = 1;

      return $resultado;
    });

    $this->otorgarPuntosSeguro($estudianteId, 'solicitar_sesion', (string) ($resultado['id'] ?? ''));

    return $resultado;
  }

  /**
   * Inscribe a un estudiante en una reserva grupal con cupos disponibles.
   *
   * @return array<string, mixed>
   * @throws InvalidArgumentException Si la reserva no admite inscripción o hay choque horario.
   */
  public function unirseReserva(int $reservaId, int $estudianteId): array {
    if ($reservaId <= 0 || $estudianteId <= 0) {
      throw new InvalidArgumentException('Los datos de la reserva no son válidos.');
    }

    $reserva = $this->ejecutarConReintentos(function () use ($reservaId, $estudianteId): array {
      $reserva = $this->reservaRepo->buscarPorId($reservaId, true);
      if (!$reserva) {
        throw new InvalidArgumentException('La reserva no existe.');
      }

      $this->reservaRepo->bloquearUsuarios([$estudianteId]);

      $participanteActivo = $this->reservaRepo->esParticipanteActivo($reservaId, $estudianteId);
      $participantes = $this->reservaRepo->contarParticipantes($reservaId);

      $this->ejecutarValidadores('unirse', [
        'reserva' => $reserva,
        'estudiante_id' => $estudianteId,
        'participante_activo' => $participanteActivo,
        'participantes' => $participantes,
        'fecha' => $reserva['fecha'],
        'hora_inicio' => substr((string) $reserva['hora_inicio'], 0, 5),
        'hora_fin' => substr((string) $reserva['hora_fin'], 0, 5),
      ]);

      if (!$this->reservaRepo->agregarParticipante($reservaId, $estudianteId)) {
        throw new InvalidArgumentException('No fue posible registrar tu participación.');
      }

      $reserva['participantes'] = $this->reservaRepo->contarParticipantes($reservaId);

      return $reserva;
    });

    $this->otorgarPuntosSeguro($estudianteId, 'solicitar_sesion', (string) $reservaId);

    return $reserva;
  }

  public function listarPorEstudiante(int $estudianteId): array {
    if ($estudianteId <= 0) {
      throw new InvalidArgumentException('El identificador de estudiante no es válido.');
    }

    return $this->reservaRepo->listarPorEstudiante($estudianteId);
  }

  public function listarPorMentor(int $mentorId): array {
    if ($mentorId <= 0) {
      throw new InvalidArgumentException('El identificador de mentor no es válido.');
    }

    return $this->reservaRepo->listarPorMentor($mentorId);
  }

  public function listarGrupalesDisponibles(int $estudianteId): array {
    if ($estudianteId <= 0) {
      throw new InvalidArgumentException('El identificador de estudiante no es válido.');
    }

    return $this->reservaRepo->listarGrupalesDisponibles($estudianteId, date('Y-m-d'));
  }

  public function cancelarParticipacion(int $reservaId, int $estudianteId): bool {
    if ($reservaId <= 0 || $estudianteId <= 0) {
      throw new InvalidArgumentException('Los datos de la reserva no son válidos.');
    }

    return $this->ejecutarConReintentos(function () use ($reservaId, $estudianteId): bool {
      $reserva = $this->reservaRepo->buscarPorId($reservaId, true);
      if (!$reserva) {
        return false;
      }

      if (!in_array($reserva['estado'], ['pendiente', 'aceptada'], true)) {
        throw new InvalidArgumentException('Esta reserva ya no admite cancelaciones.');
      }

      $cancelado = $this->reservaRepo->cancelarParticipacion($reservaId, $estudianteId);
      if ($cancelado && $this->reservaRepo->contarParticipantes($reservaId) === 0) {
        $this->reservaRepo->actualizarEstadoSistema($reservaId, 'cancelada');
      }

      return $cancelado;
    });
  }

  /**
   * Ejecuta una unidad transaccional con reintentos acotados ante deadlocks o esperas de bloqueo MySQL.
   */
  private function ejecutarConReintentos(callable $operacion, int $maxIntentos = 3): mixed {
    for ($intento = 1; $intento <= $maxIntentos; $intento++) {
      $this->reservaRepo->iniciarTransaccion();

      try {
        $resultado = $operacion();
        $this->reservaRepo->confirmarTransaccion();
        return $resultado;
      } catch (PDOException $e) {
        $this->reservaRepo->revertirTransaccion();
        $codigoDriver = (int) ($e->errorInfo[1] ?? 0);
        $esDeadlock = $e->getCode() === '40001' || in_array($codigoDriver, [1213, 1205], true);
        if ($esDeadlock && $intento < $maxIntentos) {
          usleep(15000 * $intento);
          continue;
        }
        throw $e;
      } catch (Throwable $e) {
        $this->reservaRepo->revertirTransaccion();
        throw $e;
      }
    }

    return null;
  }

  private function otorgarPuntosSeguro(int $usuarioId, string $accion, string $referencia = ''): void {
    try {
      $this->gamificacionServicio?->otorgarPuntos($usuarioId, $accion, $referencia);
    } catch (Throwable $e) {
      error_log('[StudyPlace][ReservaServicio::gamificacion] ' . $e->getMessage());
    }
  }
}
