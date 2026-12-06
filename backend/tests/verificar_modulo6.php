<?php
/**
 * Pruebas unitarias y SOLID del Módulo 6.
 * No modifica la base de datos real.
 * Ejecutar: php backend/tests/verificar_modulo6.php
 */

require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;
use App\Contratos\EspacioRepositorioInterface;
use App\Contratos\GamificacionRepositorioInterface;
use App\Contratos\MateriaRepositorioInterface;
use App\Contratos\MentorMateriaRepositorioInterface;
use App\Contratos\ReservaRepositorioInterface;
use App\Contratos\ReservaServicioInterface;
use App\Contratos\UsuarioRepositorioInterface;
use App\Contratos\ValidadorReservaInterface;
use App\Controladores\ReservaControlador;
use App\Modelos\Espacio;
use App\Modelos\Materia;
use App\Modelos\Reserva;
use App\Modelos\Usuario;
use App\Servicios\GamificacionServicio;
use App\Servicios\ReservaServicio;
use App\Validadores\ValidadorChoquesHorario;
use App\Validadores\ValidadorCupoReserva;
use App\Validadores\ValidadorDatosReserva;
use App\Validadores\ValidadorDisponibilidadReserva;
use App\Validadores\ValidadorEspacioReserva;
use App\Validadores\ValidadorEstadoParticipacionReserva;
use App\Validadores\ValidadorMateriaMentor;

final class ReservaRepositorioFalsoM6 implements ReservaRepositorioInterface {
  public bool $transaccion = false;
  public bool $confirmada = false;
  public bool $revertida = false;
  public bool $choqueMentor = false;
  public bool $choqueEstudiante = false;
  public bool $choqueEspacio = false;
  public bool $participanteActivo = false;
  public int $participantes = 1;
  public array $usuariosBloqueados = [];
  public ?array $reserva = null;
  public ?string $estadoActualizado = null;

  public function iniciarTransaccion(): void { $this->transaccion = true; }
  public function confirmarTransaccion(): void { $this->confirmada = true; $this->transaccion = false; }
  public function revertirTransaccion(): void { $this->revertida = true; $this->transaccion = false; }

  public function bloquearDisponibilidad(int $id): ?array {
    return [
      'id' => $id,
      'mentor_id' => 10,
      'dia_semana' => $this->diaPrueba(),
      'hora_inicio' => '08:00:00',
      'hora_fin' => '18:00:00',
      'estado' => 'activo',
    ];
  }

  public function bloquearEspacio(int $id): ?array {
    return ['id' => $id, 'estado' => 'activo'];
  }

  private function diaPrueba(): string {
    $dias = [
      'Monday' => 'lunes', 'Tuesday' => 'martes', 'Wednesday' => 'miercoles',
      'Thursday' => 'jueves', 'Friday' => 'viernes', 'Saturday' => 'sabado', 'Sunday' => 'domingo',
    ];
    return $dias[(new DateTimeImmutable('+7 days'))->format('l')];
  }

  public function bloquearUsuarios(array $ids): void { $this->usuariosBloqueados = $ids; }

  public function crear(Reserva $reserva): Reserva {
    $datos = $reserva->toArray();
    $datos['id'] = 50;
    $this->reserva = $datos;
    $this->participantes = 1;
    return Reserva::fromArray($datos);
  }

  public function buscarPorId(int $id, bool $bloquear = false): ?array {
    if ($this->reserva === null) {
      $this->reserva = [
        'id' => $id,
        'mentor_id' => 10,
        'materia_id' => 20,
        'disponibilidad_id' => 1,
        'espacio_id' => null,
        'solicitante_id' => 11,
        'tipo' => 'grupal',
        'fecha' => (new DateTimeImmutable('+7 days'))->format('Y-m-d'),
        'hora_inicio' => '10:00:00',
        'hora_fin' => '11:00:00',
        'cupo_maximo' => 3,
        'estado' => 'pendiente',
      ];
    }
    $r = $this->reserva;
    $r['participantes'] = $this->participantes;
    return $r;
  }

  public function agregarParticipante(int $reservaId, int $estudianteId): bool {
    $this->participantes++;
    $this->participanteActivo = true;
    return true;
  }

  public function esParticipanteActivo(int $reservaId, int $estudianteId): bool { return $this->participanteActivo; }
  public function contarParticipantes(int $reservaId): int { return $this->participantes; }
  public function existeChoqueMentor(int $mentorId, string $fecha, string $inicio, string $fin, ?int $excluirReservaId = null): bool { return $this->choqueMentor; }
  public function existeChoqueEstudiante(int $estudianteId, string $fecha, string $inicio, string $fin): bool { return $this->choqueEstudiante; }
  public function existeChoqueEspacio(int $espacioId, string $fecha, string $inicio, string $fin, ?int $excluirReservaId = null): bool { return $this->choqueEspacio; }
  public function listarPorEstudiante(int $estudianteId): array { return []; }
  public function listarPorMentor(int $mentorId): array { return []; }
  public function listarGrupalesDisponibles(int $estudianteId, ?string $fechaActual = null): array { return []; }
  public function existeReservaActivaEnDisponibilidad(int $disponibilidadId, string $fechaActual, ?string $nuevoDia = null, ?string $nuevoInicio = null, ?string $nuevoFin = null): bool { return false; }

  public function cancelarParticipacion(int $reservaId, int $estudianteId): bool {
    if ($this->participantes > 0) {
      $this->participantes--;
    }
    return true;
  }

  public function actualizarEstadoSistema(int $reservaId, string $estado): bool {
    $this->estadoActualizado = $estado;
    return true;
  }
}

final class MateriaRepoFalsoM6 implements MateriaRepositorioInterface {
  public function obtenerTodas(?string $estado = null): array { return []; }
  public function buscarPorId(int $id): ?Materia {
    return $id === 20 ? new Materia(20, 'MAT-101', 'Cálculo', null, 'activo') : null;
  }
  public function buscarPorCodigo(string $codigo): ?Materia { return null; }
  public function crear(Materia $materia): Materia { return $materia; }
  public function actualizar(Materia $materia): bool { return true; }
  public function eliminar(int $id, bool $bajaLogica = true): bool { return true; }
  public function existeCodigo(string $codigo, ?int $excluirId = null): bool { return false; }
}

final class MentorMateriaRepoFalsoM6 implements MentorMateriaRepositorioInterface {
  public array $materiasIds = [20];
  public function obtenerMateriasPorMentor(int $usuarioId): array { return []; }
  public function obtenerIdsMateriasPorMentor(int $usuarioId): array { return $this->materiasIds; }
  public function sincronizarMateriasMentor(int $usuarioId, array $materiaIds): bool { return true; }
  public function obtenerMentoresPorMateria(int $materiaId): array { return []; }
}

final class EspacioRepoFalsoM6 implements EspacioRepositorioInterface {
  public function obtenerTodos(?string $tipo = null, ?string $estado = null): array { return []; }
  public function buscarPorId(int $id): ?Espacio {
    if ($id === 5) return new Espacio(5, 'Aula 104', 'fisico', 3, 'Piso 1', null, 'activo');
    return null;
  }
  public function crear(Espacio $espacio): Espacio { return $espacio; }
  public function actualizar(Espacio $espacio): bool { return true; }
  public function eliminar(int $id, bool $bajaLogica = true): bool { return true; }
}

final class GamificacionRepoFalsoM6 implements GamificacionRepositorioInterface {
  public array $otorgados = [];
  public function obtenerReglaActiva(string $accion): ?array { return ['accion' => $accion, 'puntos' => 10]; }
  public function registrarXp(int $usuarioId, string $accion, string $referencia, int $puntos): bool {
    $this->otorgados[] = [$usuarioId, $accion, $referencia, $puntos];
    return true;
  }
  public function obtenerXpTotal(int $usuarioId): int { return 10; }
  public function obtenerHistorialPorUsuario(int $usuarioId, int $limite = 50): array { return []; }
  public function listarReglasActivas(): array { return []; }
}

final class UsuarioRepoFalsoM6 implements UsuarioRepositorioInterface {
  public function buscarPorId(int $id): ?Usuario {
    if ($id === 10) return new Usuario(10, 'Mentor Prueba', 'mentor@test.local', 'x', 'mentor', null, 'activo');
    return null;
  }
  public function buscarPorCorreo(string $correo): ?Usuario { return null; }
  public function crear(Usuario $usuario): Usuario { return $usuario; }
  public function actualizar(Usuario $usuario): bool { return true; }
  public function existeCorreo(string $correo): bool { return false; }
  public function existeOtroConCorreo(string $correo, int $idExcluir): bool { return false; }
  public function listar(array $filtros = []): array { return []; }
  public function actualizarRol(int $id, string $rol): bool { return true; }
  public function actualizarEstado(int $id, string $estado): bool { return true; }
  public function registrarIntentoFallido(int $id, int $intentos, bool $bloquear = false): bool { return true; }
  public function reiniciarIntentosFallidos(int $id): bool { return true; }
}

function crearServicioPrueba(
  ReservaRepositorioFalsoM6 $repo,
  ?MentorMateriaRepoFalsoM6 $mmRepo = null,
  ?GamificacionRepoFalsoM6 $gamRepo = null
): ReservaServicio {
  $validadores = [
    new ValidadorDatosReserva(),
    new ValidadorDisponibilidadReserva(new UsuarioRepoFalsoM6()),
    new ValidadorMateriaMentor(new MateriaRepoFalsoM6(), $mmRepo ?? new MentorMateriaRepoFalsoM6()),
    new ValidadorEspacioReserva(new EspacioRepoFalsoM6(), $repo),
    new ValidadorChoquesHorario($repo),
    new ValidadorEstadoParticipacionReserva(),
    new ValidadorCupoReserva(),
  ];
  $gam = $gamRepo ? new GamificacionServicio($gamRepo) : null;
  return new ReservaServicio($repo, $validadores, $gam);
}

$correctas = 0; $fallidas = 0;
function comprobar(string $nombre, callable $prueba): void {
  global $correctas, $fallidas;
  try { $prueba(); echo "\033[32m✔ [PASS]\033[0m $nombre\n"; $correctas++; }
  catch (Throwable $e) { echo "\033[31m✘ [FAIL]\033[0m $nombre: {$e->getMessage()}\n"; $fallidas++; }
}

function esperarError(callable $accion, string $fragmento): void {
  try { $accion(); } catch (InvalidArgumentException $e) {
    if (str_contains($e->getMessage(), $fragmento)) return;
    throw new RuntimeException('Mensaje inesperado: ' . $e->getMessage());
  }
  throw new RuntimeException('Se esperaba InvalidArgumentException.');
}

function datosBase(array $cambios = []): array {
  return array_merge([
    'disponibilidad_id' => 1,
    'materia_id' => 20,
    'fecha' => (new DateTimeImmutable('+7 days'))->format('Y-m-d'),
    'hora_inicio' => '10:00',
    'hora_fin' => '11:00',
    'tipo' => 'individual',
    'cupo_maximo' => 1,
  ], $cambios);
}

comprobar('SOLID (DIP/OCP): Contenedor resuelve ReservaServicioInterface y ReservaControlador', function () {
  $contenedor = new Contenedor(new PDO('sqlite::memory:'));
  $s = $contenedor->obtenerReservaServicio();
  $c = $contenedor->obtenerReservaControlador();
  if (!($s instanceof ReservaServicioInterface) || !($c instanceof ReservaControlador)) {
    throw new RuntimeException('Contratos o controlador inválidos.');
  }
  if (!((new ValidadorDatosReserva()) instanceof ValidadorReservaInterface)) {
    throw new RuntimeException('Validador no implementa ValidadorReservaInterface.');
  }
});

comprobar('Rechaza reserva individual con cupo distinto de 1', function () {
  $s = crearServicioPrueba(new ReservaRepositorioFalsoM6());
  esperarError(fn() => $s->crearReserva(11, datosBase(['cupo_maximo' => 2])), 'cupo');
});

comprobar('Rechaza reserva grupal con cupo menor de 2', function () {
  $s = crearServicioPrueba(new ReservaRepositorioFalsoM6());
  esperarError(fn() => $s->crearReserva(11, datosBase(['tipo' => 'grupal', 'cupo_maximo' => 1])), 'cupo');
});

comprobar('Rechaza horario donde inicio no es anterior al fin', function () {
  $s = crearServicioPrueba(new ReservaRepositorioFalsoM6());
  esperarError(fn() => $s->crearReserva(11, datosBase(['hora_inicio' => '11:00', 'hora_fin' => '10:00'])), 'horario');
});

comprobar('Rechaza si el mentor no domina la materia seleccionada', function () {
  $mm = new MentorMateriaRepoFalsoM6();
  $mm->materiasIds = [];
  $s = crearServicioPrueba(new ReservaRepositorioFalsoM6(), $mm);
  esperarError(fn() => $s->crearReserva(11, datosBase()), 'no imparte');
});

comprobar('Rechaza si el cupo supera la capacidad del espacio físico', function () {
  $s = crearServicioPrueba(new ReservaRepositorioFalsoM6());
  esperarError(fn() => $s->crearReserva(11, datosBase(['tipo' => 'grupal', 'cupo_maximo' => 5, 'espacio_id' => 5])), 'capacidad');
});

comprobar('Rechaza choque de horario del espacio físico', function () {
  $r = new ReservaRepositorioFalsoM6();
  $r->choqueEspacio = true;
  $s = crearServicioPrueba($r);
  esperarError(fn() => $s->crearReserva(11, datosBase(['espacio_id' => 5])), 'espacio físico ya está reservado');
});

comprobar('Rechaza choque de horario del mentor y revierte transacción', function () {
  $r = new ReservaRepositorioFalsoM6();
  $r->choqueMentor = true;
  $s = crearServicioPrueba($r);
  esperarError(fn() => $s->crearReserva(11, datosBase()), 'mentor ya tiene');
  if (!$r->revertida) throw new RuntimeException('No revirtió la transacción.');
});

comprobar('Rechaza choque de horario del estudiante y revierte transacción', function () {
  $r = new ReservaRepositorioFalsoM6();
  $r->choqueEstudiante = true;
  $s = crearServicioPrueba($r);
  esperarError(fn() => $s->crearReserva(11, datosBase()), 'Ya tienes');
  if (!$r->revertida) throw new RuntimeException('No revirtió la transacción.');
});

comprobar('Crea reserva válida, bloquea usuarios y otorga XP solicitar_sesion', function () {
  $r = new ReservaRepositorioFalsoM6();
  $gam = new GamificacionRepoFalsoM6();
  $s = crearServicioPrueba($r, null, $gam);
  $resultado = $s->crearReserva(11, datosBase(['espacio_id' => 5]));
  if (($resultado['id'] ?? null) !== 50 || $resultado['participantes'] !== 1 || !$r->confirmada) {
    throw new RuntimeException('No creó/confirmó la reserva correctamente.');
  }
  if ($r->usuariosBloqueados !== [10, 11]) {
    throw new RuntimeException('No bloqueó los usuarios esperados.');
  }
  if (count($gam->otorgados) !== 1 || $gam->otorgados[0][1] !== 'solicitar_sesion' || $gam->otorgados[0][2] !== '50') {
    throw new RuntimeException('No otorgó XP por solicitar_sesion.');
  }
});

comprobar('Rechaza unirse cuando la reserva grupal ya está llena', function () {
  $r = new ReservaRepositorioFalsoM6();
  $r->participantes = 3;
  $s = crearServicioPrueba($r);
  esperarError(fn() => $s->unirseReserva(50, 12), 'cupo máximo');
  if (!$r->revertida) throw new RuntimeException('No revirtió la transacción.');
});

comprobar('Rechaza unirse si el estudiante tiene choque de horario', function () {
  $r = new ReservaRepositorioFalsoM6();
  $r->choqueEstudiante = true;
  $s = crearServicioPrueba($r);
  esperarError(fn() => $s->unirseReserva(50, 12), 'otra tutoría');
});

comprobar('Permite unirse a reserva grupal disponible (2 participantes) y bloquea al estudiante', function () {
  $r = new ReservaRepositorioFalsoM6();
  $gam = new GamificacionRepoFalsoM6();
  $s = crearServicioPrueba($r, null, $gam);
  $resultado = $s->unirseReserva(50, 12);
  if (($resultado['participantes'] ?? null) !== 2 || !$r->confirmada || $r->usuariosBloqueados !== [12]) {
    throw new RuntimeException('No completó inscripción y bloqueo.');
  }
  if (count($gam->otorgados) !== 1 || $gam->otorgados[0][0] !== 12) {
    throw new RuntimeException('No otorgó XP al unirse.');
  }
});

comprobar('Al cancelar el último participante, el servicio marca la reserva como cancelada', function () {
  $r = new ReservaRepositorioFalsoM6();
  $r->participantes = 1;
  $s = crearServicioPrueba($r);
  $ok = $s->cancelarParticipacion(50, 11);
  if (!$ok || $r->estadoActualizado !== 'cancelada') {
    throw new RuntimeException('No actualizó el estado de la reserva a cancelada.');
  }
});

echo "\nResultado M6: $correctas correctas; $fallidas fallidas.\n";
exit($fallidas === 0 ? 0 : 1);
