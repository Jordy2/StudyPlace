<?php

namespace App\Servicios;

use App\Contratos\ReservaRepositorioInterface;
use App\Contratos\SolicitudServicioInterface;
use App\Excepciones\ConflictoReservaException;
use DateTimeImmutable;
use DomainException;
use InvalidArgumentException;
use OutOfBoundsException;
use PDOException;
use RuntimeException;
use Throwable;

/**
 * Servicio de gestión de solicitudes: el mentor acepta o rechaza reservas pendientes bajo bloqueo de fila (RF12).
 */
class SolicitudServicio implements SolicitudServicioInterface {
  private const ESTADOS_LISTADO = ['pendiente', 'aceptada', 'rechazada', 'cancelada', 'completada'];

  /** @var callable(): DateTimeImmutable */
  private $reloj;

  /** @param callable(): DateTimeImmutable|null $reloj Fuente de la hora actual; se inyecta en las pruebas. */
  public function __construct(
    private ReservaRepositorioInterface $reservaRepo,
    ?callable $reloj = null
  ) {
    $this->reloj = $reloj ?? static fn(): DateTimeImmutable => new DateTimeImmutable('now');
  }

  public function listarSolicitudes(int $mentorId, ?string $estado = 'pendiente'): array {
    if ($mentorId <= 0) {
      throw new InvalidArgumentException('El identificador de mentor no es válido.');
    }

    $estado = $estado === null ? 'pendiente' : strtolower(trim($estado));
    if ($estado !== 'todas' && !in_array($estado, self::ESTADOS_LISTADO, true)) {
      throw new InvalidArgumentException('El estado solicitado no es válido.');
    }

    $reservas = $this->reservaRepo->listarPorMentor($mentorId);
    if ($estado !== 'todas') {
      $reservas = array_values(array_filter(
        $reservas,
        static fn(array $r): bool => ($r['estado'] ?? '') === $estado
      ));
    }

    // Las pendientes se muestran de la más próxima a la más lejana para atenderlas en orden.
    if ($estado === 'pendiente') {
      usort($reservas, static fn(array $a, array $b): int =>
        [(string) $a['fecha'], (string) $a['hora_inicio']] <=> [(string) $b['fecha'], (string) $b['hora_inicio']]
      );
    }

    return $reservas;
  }

  public function aceptarSolicitud(int $reservaId, int $mentorId): array {
    return $this->resolverSolicitud($reservaId, $mentorId, 'aceptada');
  }

  public function rechazarSolicitud(int $reservaId, int $mentorId): array {
    return $this->resolverSolicitud($reservaId, $mentorId, 'rechazada');
  }

  /**
   * Cambia el estado de una solicitud pendiente a 'aceptada' o 'rechazada' dentro de una transacción.
   *
   * @return array<string, mixed>
   * @throws OutOfBoundsException Si la solicitud no existe.
   * @throws DomainException Si la solicitud pertenece a otro mentor.
   * @throws ConflictoReservaException Si ya no está pendiente o genera choque de horario/espacio.
   */
  private function resolverSolicitud(int $reservaId, int $mentorId, string $nuevoEstado): array {
    if ($reservaId <= 0 || $mentorId <= 0) {
      throw new InvalidArgumentException('Los datos de la solicitud no son válidos.');
    }

    return $this->ejecutarConReintentos(function () use ($reservaId, $mentorId, $nuevoEstado): array {
      $reserva = $this->reservaRepo->buscarPorId($reservaId, true);
      if (!$reserva) {
        throw new OutOfBoundsException('La solicitud no existe.');
      }

      if ((int) $reserva['mentor_id'] !== $mentorId) {
        throw new DomainException('Esta solicitud no pertenece a tu agenda.');
      }

      if (($reserva['estado'] ?? '') !== 'pendiente') {
        throw new ConflictoReservaException(
          'Solo puedes gestionar solicitudes pendientes; esta solicitud está ' . $reserva['estado'] . '.'
        );
      }

      if ($nuevoEstado === 'aceptada') {
        $this->validarAceptacion($reserva);
      }

      if (!$this->reservaRepo->actualizarEstadoSistema($reservaId, $nuevoEstado)) {
        throw new RuntimeException('No fue posible actualizar el estado de la solicitud.');
      }

      $reserva['estado'] = $nuevoEstado;
      return $reserva;
    });
  }

  /**
   * Reglas adicionales al aceptar: horario vigente, participantes activos y ausencia de choques.
   *
   * @param array<string, mixed> $reserva
   */
  private function validarAceptacion(array $reserva): void {
    $fecha = (string) $reserva['fecha'];
    $inicio = substr((string) $reserva['hora_inicio'], 0, 5);
    $fin = substr((string) $reserva['hora_fin'], 0, 5);
    $reservaId = (int) $reserva['id'];

    $terminaEn = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $fecha . ' ' . $fin);
    if ($terminaEn !== false && $terminaEn <= ($this->reloj)()) {
      throw new InvalidArgumentException('No puedes aceptar una tutoría cuyo horario ya pasó.');
    }

    if ((int) ($reserva['participantes'] ?? 0) < 1) {
      throw new ConflictoReservaException('La solicitud ya no tiene participantes activos.');
    }

    if ($this->reservaRepo->existeChoqueMentor((int) $reserva['mentor_id'], $fecha, $inicio, $fin, $reservaId)) {
      throw new ConflictoReservaException('Ya tienes otra tutoría en ese horario.');
    }

    $espacioId = $reserva['espacio_id'] ?? null;
    if ($espacioId !== null && $espacioId !== ''
      && $this->reservaRepo->existeChoqueEspacio((int) $espacioId, $fecha, $inicio, $fin, $reservaId)) {
      throw new ConflictoReservaException('El espacio seleccionado ya está ocupado en ese horario.');
    }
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

    throw new RuntimeException('No fue posible completar la operación.');
  }
}
