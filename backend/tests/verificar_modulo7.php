<?php
/**
 * Pruebas unitarias y SOLID del Módulo 7 (gestión de solicitudes: aceptar o rechazar, RF12).
 * No modifica la base de datos real.
 * Ejecutar: php backend/tests/verificar_modulo7.php
 */

require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;
use App\Contratos\ReservaRepositorioInterface;
use App\Contratos\SolicitudServicioInterface;
use App\Controladores\SolicitudControlador;
use App\Excepciones\ConflictoReservaException;
use App\Modelos\Reserva;
use App\Servicios\SolicitudServicio;

final class ReservaRepositorioFalsoM7 implements ReservaRepositorioInterface {
  public bool $confirmada = false;
  public bool $revertida = false;
  public bool $choqueMentor = false;
  public bool $choqueEspacio = false;
  public ?bool $bloqueoSolicitado = null;
  public ?string $estadoActualizado = null;
  /** @var array<int, array<string, mixed>> */
  public array $reservas = [];
  /** @var array<string, mixed>|null */
  public ?array $reserva = null;

  public function iniciarTransaccion(): void {}
  public function confirmarTransaccion(): void { $this->confirmada = true; }
  public function revertirTransaccion(): void { $this->revertida = true; }
  public function bloquearDisponibilidad(int $id): ?array { return null; }
  public function bloquearEspacio(int $id): ?array { return null; }
  public function bloquearUsuarios(array $ids): void {}

  public function buscarPorId(int $id, bool $bloquear = false): ?array {
    $this->bloqueoSolicitado = $bloquear;
    return $this->reserva;
  }

  public function esParticipanteActivo(int $reservaId, int $estudianteId): bool { return true; }
  public function contarParticipantes(int $reservaId): int { return (int) ($this->reserva['participantes'] ?? 0); }
  public function existeChoqueMentor(int $mentorId, string $fecha, string $inicio, string $fin, ?int $excluirReservaId = null): bool { return $this->choqueMentor; }
  public function existeChoqueEstudiante(int $estudianteId, string $fecha, string $inicio, string $fin): bool { return false; }
  public function existeChoqueEspacio(int $espacioId, string $fecha, string $inicio, string $fin, ?int $excluirReservaId = null): bool { return $this->choqueEspacio; }
  public function listarPorEstudiante(int $estudianteId): array { return []; }
  public function listarPorMentor(int $mentorId): array { return $this->reservas; }
  public function listarGrupalesDisponibles(int $estudianteId, ?string $fechaActual = null): array { return []; }
  public function existeReservaActivaEnDisponibilidad(int $disponibilidadId, string $fechaActual, ?string $nuevoDia = null, ?string $nuevoInicio = null, ?string $nuevoFin = null): bool { return false; }
  public function crear(Reserva $reserva): Reserva { return $reserva; }
  public function agregarParticipante(int $reservaId, int $estudianteId): bool { return true; }
  public function cancelarParticipacion(int $reservaId, int $estudianteId): bool { return true; }

  public function actualizarEstadoSistema(int $reservaId, string $estado): bool {
    $this->estadoActualizado = $estado;
    return true;
  }
}

$correctas = 0; $fallidas = 0;
function comprobar(string $nombre, callable $prueba): void {
  global $correctas, $fallidas;
  try { $prueba(); echo "\033[32m✔ [PASS]\033[0m $nombre\n"; $correctas++; }
  catch (Throwable $e) { echo "\033[31m✘ [FAIL]\033[0m $nombre: {$e->getMessage()}\n"; $fallidas++; }
}

/** Verifica que la acción lance la excepción indicada con un fragmento del mensaje. */
function esperarExcepcion(callable $accion, string $clase, string $fragmento): void {
  try { $accion(); } catch (Throwable $e) {
    if (!($e instanceof $clase)) throw new RuntimeException('Excepción inesperada: ' . get_class($e) . ' - ' . $e->getMessage());
    if (!str_contains($e->getMessage(), $fragmento)) throw new RuntimeException('Mensaje inesperado: ' . $e->getMessage());
    return;
  }
  throw new RuntimeException("Se esperaba $clase.");
}

function solicitudBase(array $cambios = []): array {
  return array_merge([
    'id' => 50,
    'mentor_id' => 10,
    'materia_id' => 20,
    'disponibilidad_id' => 1,
    'espacio_id' => null,
    'solicitante_id' => 11,
    'tipo' => 'individual',
    'fecha' => (new DateTimeImmutable('+7 days'))->format('Y-m-d'),
    'hora_inicio' => '10:00:00',
    'hora_fin' => '11:00:00',
    'cupo_maximo' => 1,
    'estado' => 'pendiente',
    'participantes' => 1,
  ], $cambios);
}

function crearServicio(ReservaRepositorioFalsoM7 $repo, ?DateTimeImmutable $ahora = null): SolicitudServicio {
  return new SolicitudServicio($repo, $ahora ? static fn() => $ahora : null);
}

comprobar('SOLID (DIP): Contenedor resuelve SolicitudServicioInterface y SolicitudControlador', function () {
  $contenedor = new Contenedor(new PDO('sqlite::memory:'));
  $s = $contenedor->obtenerSolicitudServicio();
  $c = $contenedor->obtenerSolicitudControlador();
  if (!($s instanceof SolicitudServicioInterface) || !($c instanceof SolicitudControlador)) {
    throw new RuntimeException('Contrato o controlador inválidos.');
  }
});

comprobar('Lista solo las solicitudes pendientes, de la más próxima a la más lejana', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reservas = [
    solicitudBase(['id' => 1, 'fecha' => '2030-01-20']),
    solicitudBase(['id' => 2, 'estado' => 'aceptada', 'fecha' => '2030-01-10']),
    solicitudBase(['id' => 3, 'fecha' => '2030-01-05']),
  ];
  $lista = crearServicio($r)->listarSolicitudes(10);
  $ids = array_map(fn($x) => $x['id'], $lista);
  if ($ids !== [3, 1]) throw new RuntimeException('Resultado inesperado: ' . json_encode($ids));
});

comprobar('El filtro "todas" devuelve todas las reservas del mentor', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reservas = [solicitudBase(['id' => 1]), solicitudBase(['id' => 2, 'estado' => 'rechazada'])];
  if (count(crearServicio($r)->listarSolicitudes(10, 'todas')) !== 2) throw new RuntimeException('No devolvió todas.');
});

comprobar('Rechaza un estado de filtro inválido', function () {
  esperarExcepcion(fn() => crearServicio(new ReservaRepositorioFalsoM7())->listarSolicitudes(10, 'xyz'), InvalidArgumentException::class, 'estado solicitado');
});

comprobar('Acepta una solicitud pendiente bajo bloqueo y confirma la transacción', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase();
  $res = crearServicio($r)->aceptarSolicitud(50, 10);
  if ($res['estado'] !== 'aceptada' || $r->estadoActualizado !== 'aceptada') throw new RuntimeException('No pasó a aceptada.');
  if ($r->bloqueoSolicitado !== true || !$r->confirmada || $r->revertida) throw new RuntimeException('Bloqueo o transacción incorrectos.');
});

comprobar('Rechaza una solicitud pendiente', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase();
  $res = crearServicio($r)->rechazarSolicitud(50, 10);
  if ($res['estado'] !== 'rechazada' || $r->estadoActualizado !== 'rechazada' || !$r->confirmada) {
    throw new RuntimeException('No pasó a rechazada.');
  }
});

comprobar('No permite gestionar la solicitud de otro mentor y revierte', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase(['mentor_id' => 99]);
  esperarExcepcion(fn() => crearServicio($r)->aceptarSolicitud(50, 10), DomainException::class, 'no pertenece');
  if (!$r->revertida || $r->estadoActualizado !== null) throw new RuntimeException('Modificó una solicitud ajena.');
});

comprobar('Responde "no existe" cuando la solicitud no se encuentra', function () {
  $r = new ReservaRepositorioFalsoM7();
  esperarExcepcion(fn() => crearServicio($r)->rechazarSolicitud(50, 10), OutOfBoundsException::class, 'no existe');
});

comprobar('No permite gestionar una solicitud que ya no está pendiente', function () {
  foreach (['aceptada', 'rechazada', 'cancelada', 'completada'] as $estado) {
    $r = new ReservaRepositorioFalsoM7();
    $r->reserva = solicitudBase(['estado' => $estado]);
    esperarExcepcion(fn() => crearServicio($r)->aceptarSolicitud(50, 10), ConflictoReservaException::class, $estado);
    esperarExcepcion(fn() => crearServicio($r)->rechazarSolicitud(50, 10), ConflictoReservaException::class, $estado);
  }
});

comprobar('No acepta una tutoría cuyo horario ya pasó, pero sí permite rechazarla', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase(['fecha' => '2020-01-01']);
  esperarExcepcion(fn() => crearServicio($r)->aceptarSolicitud(50, 10), InvalidArgumentException::class, 'ya pasó');
  $r2 = new ReservaRepositorioFalsoM7();
  $r2->reserva = solicitudBase(['fecha' => '2020-01-01']);
  if (crearServicio($r2)->rechazarSolicitud(50, 10)['estado'] !== 'rechazada') throw new RuntimeException('No permitió rechazar.');
});

comprobar('No acepta si el mentor tiene choque de horario', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase();
  $r->choqueMentor = true;
  esperarExcepcion(fn() => crearServicio($r)->aceptarSolicitud(50, 10), ConflictoReservaException::class, 'otra tutoría');
  if (!$r->revertida || $r->estadoActualizado !== null) throw new RuntimeException('Cambió el estado pese al choque.');
});

comprobar('No acepta si el espacio asignado ya está ocupado', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase(['espacio_id' => 3]);
  $r->choqueEspacio = true;
  esperarExcepcion(fn() => crearServicio($r)->aceptarSolicitud(50, 10), ConflictoReservaException::class, 'espacio');
});

comprobar('No acepta si todos los participantes ya cancelaron', function () {
  $r = new ReservaRepositorioFalsoM7();
  $r->reserva = solicitudBase(['participantes' => 0]);
  esperarExcepcion(fn() => crearServicio($r)->aceptarSolicitud(50, 10), ConflictoReservaException::class, 'participantes');
});

comprobar('Valida identificadores no positivos', function () {
  $s = crearServicio(new ReservaRepositorioFalsoM7());
  esperarExcepcion(fn() => $s->aceptarSolicitud(0, 10), InvalidArgumentException::class, 'no son válidos');
  esperarExcepcion(fn() => $s->rechazarSolicitud(50, 0), InvalidArgumentException::class, 'no son válidos');
});

echo "\nResultado M7: $correctas correctas; $fallidas fallidas.\n";
exit($fallidas === 0 ? 0 : 1);
