<?php

namespace App\Servicios;

use App\Contratos\GamificacionServicioInterface;
use App\Contratos\MateriaRepositorioInterface;
use App\Contratos\MentorMateriaRepositorioInterface;
use App\Contratos\PerfilServicioInterface;
use App\Contratos\UsuarioRepositorioInterface;
use DomainException;
use InvalidArgumentException;
use Throwable;

/**
 * Servicio de consulta y edición del perfil académico y materias dominadas del mentor (RF5).
 */
class PerfilServicio implements PerfilServicioInterface {
  private UsuarioRepositorioInterface $usuarioRepo;
  private MentorMateriaRepositorioInterface $mentorMateriaRepo;
  private MateriaRepositorioInterface $materiaRepo;
  private ?GamificacionServicioInterface $gamificacionServicio;

  public function __construct(
    UsuarioRepositorioInterface $usuarioRepo,
    MentorMateriaRepositorioInterface $mentorMateriaRepo,
    MateriaRepositorioInterface $materiaRepo,
    ?GamificacionServicioInterface $gamificacionServicio = null
  ) {
    $this->usuarioRepo = $usuarioRepo;
    $this->mentorMateriaRepo = $mentorMateriaRepo;
    $this->materiaRepo = $materiaRepo;
    $this->gamificacionServicio = $gamificacionServicio;
  }

  public function obtenerPerfil(int $usuarioId): array {
    $usuario = $this->usuarioRepo->buscarPorId($usuarioId);

    if ($usuario === null) {
      throw new InvalidArgumentException('El usuario solicitado no existe.');
    }

    if (!$usuario->esActivo()) {
      throw new DomainException('La cuenta del usuario no se encuentra activa.');
    }

    $resultado = [
      'usuario' => $usuario->toArray(),
    ];

    if ($usuario->tieneRol('mentor')) {
      $materiasDominadas = $this->mentorMateriaRepo->obtenerMateriasPorMentor($usuarioId);
      $materiasIds = $this->mentorMateriaRepo->obtenerIdsMateriasPorMentor($usuarioId);
      $catalogoMaterias = $this->materiaRepo->obtenerTodas('activo');

      $resultado['materias_dominadas'] = array_map(fn($m) => $m->toArray(), $materiasDominadas);
      $resultado['materias_ids'] = $materiasIds;
      $resultado['catalogo_materias'] = array_map(fn($m) => $m->toArray(), $catalogoMaterias);
    }

    return $resultado;
  }

  public function actualizarPerfil(int $usuarioId, array $datos): array {
    $usuario = $this->usuarioRepo->buscarPorId($usuarioId);

    if ($usuario === null) {
      throw new InvalidArgumentException('El usuario solicitado no existe.');
    }

    if (!$usuario->esActivo()) {
      throw new DomainException('No se puede actualizar el perfil de una cuenta inactiva o suspendida.');
    }

    $this->actualizarDatosBasicos($usuario, $usuarioId, $datos);
    $this->actualizarSemestreSegunRol($usuario, $datos);
    $this->actualizarPasswordOpcional($usuario, $datos);

    $this->usuarioRepo->actualizar($usuario);

    if ($usuario->tieneRol('mentor') && array_key_exists('materias', $datos)) {
      $this->sincronizarMateriasMentor($usuarioId, $datos['materias']);
    }

    try {
      $this->gamificacionServicio?->otorgarPuntos($usuarioId, 'completar_perfil');
    } catch (Throwable $e) {
      error_log('[StudyPlace][PerfilServicio::gamificacion] ' . $e->getMessage());
    }

    return $this->obtenerPerfil($usuarioId);
  }

  private function actualizarDatosBasicos(\App\Modelos\Usuario $usuario, int $usuarioId, array $datos): void {
    $nombre = isset($datos['nombre']) ? trim((string)$datos['nombre']) : $usuario->getNombre();
    if ($nombre === '') {
      throw new InvalidArgumentException('El nombre completo es obligatorio.');
    }
    if (mb_strlen($nombre) > 100) {
      throw new InvalidArgumentException('El nombre no puede exceder los 100 caracteres.');
    }
    $usuario->setNombre($nombre);

    $correo = isset($datos['correo']) ? mb_strtolower(trim((string)$datos['correo'])) : $usuario->getCorreo();
    if ($correo === '' || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
      throw new InvalidArgumentException('El correo electrónico ingresado no tiene un formato válido.');
    }
    if (mb_strlen($correo) > 150) {
      throw new InvalidArgumentException('El correo electrónico no puede exceder los 150 caracteres.');
    }
    if ($correo !== $usuario->getCorreo() && $this->usuarioRepo->existeOtroConCorreo($correo, $usuarioId)) {
      throw new InvalidArgumentException('El correo electrónico ya se encuentra registrado por otro usuario.');
    }
    $usuario->setCorreo($correo);
  }

  private function actualizarSemestreSegunRol(\App\Modelos\Usuario $usuario, array $datos): void {
    if (!$usuario->tieneRol('estudiante')) {
      $usuario->setSemestre(null);
      return;
    }

    if (!array_key_exists('semestre', $datos)) {
      return;
    }

    if ($datos['semestre'] === '' || $datos['semestre'] === null) {
      throw new InvalidArgumentException('El semestre actual es obligatorio para el perfil de estudiante.');
    }

    $semestreNum = filter_var($datos['semestre'], FILTER_VALIDATE_INT);
    if ($semestreNum === false || $semestreNum < 1 || $semestreNum > 12) {
      throw new InvalidArgumentException('El semestre debe ser un número entero válido entre 1 y 12.');
    }
    $usuario->setSemestre($semestreNum);
  }

  private function actualizarPasswordOpcional(\App\Modelos\Usuario $usuario, array $datos): void {
    $password = $datos['password'] ?? null;
    if ($password === null || trim((string)$password) === '') {
      return;
    }

    if (strlen((string)$password) < 8) {
      throw new InvalidArgumentException('La nueva contraseña debe tener al menos 8 caracteres.');
    }

    if (isset($datos['password_confirm']) && $datos['password_confirm'] !== $password) {
      throw new InvalidArgumentException('La confirmación de la nueva contraseña no coincide.');
    }

    $usuario->setPasswordHash(password_hash((string)$password, PASSWORD_DEFAULT));
  }

  private function sincronizarMateriasMentor(int $usuarioId, mixed $materiasRaw): void {
    $materiasRecibidas = is_array($materiasRaw) ? $materiasRaw : [];
    $catalogoActivas = $this->materiaRepo->obtenerTodas('activo');
    $idsActivas = [];
    foreach ($catalogoActivas as $materia) {
      $idsActivas[(int)$materia->getId()] = true;
    }

    $materiaIdsLimpios = [];
    foreach ($materiasRecibidas as $idRaw) {
      $idInt = filter_var($idRaw, FILTER_VALIDATE_INT);
      if ($idInt !== false && $idInt > 0 && isset($idsActivas[$idInt])) {
        $materiaIdsLimpios[] = $idInt;
      }
    }

    $this->mentorMateriaRepo->sincronizarMateriasMentor($usuarioId, $materiaIdsLimpios);
  }
}
