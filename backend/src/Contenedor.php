<?php

namespace App;

use App\Config\Conexion;
use App\Contratos\AuditoriaRepositorioInterface;
use App\Contratos\AuditoriaServicioInterface;
use App\Contratos\AutenticacionServicioInterface;
use App\Contratos\DisponibilidadRepositorioInterface;
use App\Contratos\DisponibilidadServicioInterface;
use App\Contratos\EspacioRepositorioInterface;
use App\Contratos\EspacioServicioInterface;
use App\Contratos\GamificacionRepositorioInterface;
use App\Contratos\GamificacionServicioInterface;
use App\Contratos\GestionUsuariosServicioInterface;
use App\Contratos\MateriaRepositorioInterface;
use App\Contratos\MateriaServicioInterface;
use App\Contratos\MentorMateriaRepositorioInterface;
use App\Contratos\PerfilServicioInterface;
use App\Contratos\ReservaRepositorioInterface;
use App\Contratos\ReservaServicioInterface;
use App\Contratos\TokenRepositorioInterface;
use App\Contratos\UsuarioRepositorioInterface;
use App\Controladores\AuditoriaControlador;
use App\Controladores\AutenticacionControlador;
use App\Controladores\BusquedaControlador;
use App\Controladores\DisponibilidadControlador;
use App\Controladores\EspacioControlador;
use App\Controladores\GamificacionControlador;
use App\Controladores\MateriaControlador;
use App\Controladores\PerfilControlador;
use App\Controladores\ReservaControlador;
use App\Controladores\UsuarioAdminControlador;
use App\Middleware\AutenticacionMiddleware;
use App\Repositorios\AuditoriaRepositorio;
use App\Repositorios\DisponibilidadRepositorio;
use App\Repositorios\EspacioRepositorio;
use App\Repositorios\GamificacionRepositorio;
use App\Repositorios\MateriaRepositorio;
use App\Repositorios\MentorMateriaRepositorio;
use App\Repositorios\ReservaRepositorio;
use App\Repositorios\TokenRepositorio;
use App\Repositorios\UsuarioRepositorio;
use App\Servicios\AuditoriaServicio;
use App\Servicios\AutenticacionServicio;
use App\Servicios\DisponibilidadServicio;
use App\Servicios\EspacioServicio;
use App\Servicios\GamificacionServicio;
use App\Servicios\GestionUsuariosServicio;
use App\Servicios\MateriaServicio;
use App\Servicios\PerfilServicio;
use App\Servicios\ReservaServicio;
use App\Validadores\ValidadorChoquesHorario;
use App\Validadores\ValidadorCupoReserva;
use App\Validadores\ValidadorDatosReserva;
use App\Validadores\ValidadorDisponibilidadReserva;
use App\Validadores\ValidadorEspacioReserva;
use App\Validadores\ValidadorMateriaMentor;
use PDO;

class Contenedor {
  private ?PDO $pdo = null;
  private ?UsuarioRepositorioInterface $usuarioRepo = null;
  private ?TokenRepositorioInterface $tokenRepo = null;
  private ?AutenticacionServicioInterface $authServicio = null;
  private ?AutenticacionMiddleware $authMiddleware = null;
  private ?AutenticacionControlador $authControlador = null;

  private ?MateriaRepositorioInterface $materiaRepo = null;
  private ?MateriaServicioInterface $materiaServicio = null;
  private ?MateriaControlador $materiaControlador = null;

  private ?EspacioRepositorioInterface $espacioRepo = null;
  private ?EspacioServicioInterface $espacioServicio = null;
  private ?EspacioControlador $espacioControlador = null;

  private ?MentorMateriaRepositorioInterface $mentorMateriaRepo = null;
  private ?PerfilServicioInterface $perfilServicio = null;
  private ?PerfilControlador $perfilControlador = null;

  private ?DisponibilidadRepositorioInterface $disponibilidadRepo = null;
  private ?DisponibilidadServicioInterface $disponibilidadServicio = null;
  private ?DisponibilidadControlador $disponibilidadControlador = null;
  private ?BusquedaControlador $busquedaControlador = null;

  private ?GamificacionRepositorioInterface $gamificacionRepo = null;
  private ?GamificacionServicioInterface $gamificacionServicio = null;
  private ?GamificacionControlador $gamificacionControlador = null;

  private ?AuditoriaRepositorioInterface $auditoriaRepo = null;
  private ?AuditoriaServicioInterface $auditoriaServicio = null;
  private ?GestionUsuariosServicioInterface $gestionUsuariosServicio = null;
  private ?UsuarioAdminControlador $usuarioAdminControlador = null;
  private ?AuditoriaControlador $auditoriaControlador = null;

  private ?ReservaRepositorioInterface $reservaRepo = null;
  private ?ReservaServicioInterface $reservaServicio = null;
  private ?ReservaControlador $reservaControlador = null;

  public function __construct(?PDO $pdo = null) {
    $this->pdo = $pdo;
  }

  public function obtenerConexion(): PDO {
    if ($this->pdo === null) {
      $this->pdo = Conexion::obtenerConexion();
    }

    return $this->pdo;
  }

  public function obtenerUsuarioRepositorio(): UsuarioRepositorioInterface {
    if ($this->usuarioRepo === null) {
      $this->usuarioRepo = new UsuarioRepositorio($this->obtenerConexion());
    }

    return $this->usuarioRepo;
  }

  public function obtenerTokenRepositorio(): TokenRepositorioInterface {
    if ($this->tokenRepo === null) {
      $this->tokenRepo = new TokenRepositorio($this->obtenerConexion());
    }

    return $this->tokenRepo;
  }

  public function obtenerAutenticacionServicio(): AutenticacionServicioInterface {
    if ($this->authServicio === null) {
      $this->authServicio = new AutenticacionServicio(
        $this->obtenerUsuarioRepositorio(),
        $this->obtenerTokenRepositorio()
      );
    }

    return $this->authServicio;
  }

  public function obtenerAutenticacionMiddleware(): AutenticacionMiddleware {
    if ($this->authMiddleware === null) {
      $this->authMiddleware = new AutenticacionMiddleware(
        $this->obtenerAutenticacionServicio()
      );
    }

    return $this->authMiddleware;
  }

  public function obtenerAutenticacionControlador(): AutenticacionControlador {
    if ($this->authControlador === null) {
      $this->authControlador = new AutenticacionControlador(
        $this->obtenerAutenticacionServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->authControlador;
  }

  public function obtenerMateriaRepositorio(): MateriaRepositorioInterface {
    if ($this->materiaRepo === null) {
      $this->materiaRepo = new MateriaRepositorio($this->obtenerConexion());
    }

    return $this->materiaRepo;
  }

  public function obtenerMateriaServicio(): MateriaServicioInterface {
    if ($this->materiaServicio === null) {
      $this->materiaServicio = new MateriaServicio(
        $this->obtenerMateriaRepositorio()
      );
    }

    return $this->materiaServicio;
  }

  public function obtenerMateriaControlador(): MateriaControlador {
    if ($this->materiaControlador === null) {
      $this->materiaControlador = new MateriaControlador(
        $this->obtenerMateriaServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->materiaControlador;
  }

  public function obtenerEspacioRepositorio(): EspacioRepositorioInterface {
    if ($this->espacioRepo === null) {
      $this->espacioRepo = new EspacioRepositorio($this->obtenerConexion());
    }

    return $this->espacioRepo;
  }

  public function obtenerEspacioServicio(): EspacioServicioInterface {
    if ($this->espacioServicio === null) {
      $this->espacioServicio = new EspacioServicio(
        $this->obtenerEspacioRepositorio()
      );
    }

    return $this->espacioServicio;
  }

  public function obtenerEspacioControlador(): EspacioControlador {
    if ($this->espacioControlador === null) {
      $this->espacioControlador = new EspacioControlador(
        $this->obtenerEspacioServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->espacioControlador;
  }

  public function obtenerMentorMateriaRepositorio(): MentorMateriaRepositorioInterface {
    if ($this->mentorMateriaRepo === null) {
      $this->mentorMateriaRepo = new MentorMateriaRepositorio($this->obtenerConexion());
    }

    return $this->mentorMateriaRepo;
  }

  public function obtenerPerfilServicio(): PerfilServicioInterface {
    if ($this->perfilServicio === null) {
      $this->perfilServicio = new PerfilServicio(
        $this->obtenerUsuarioRepositorio(),
        $this->obtenerMentorMateriaRepositorio(),
        $this->obtenerMateriaRepositorio(),
        $this->obtenerGamificacionServicio()
      );
    }

    return $this->perfilServicio;
  }

  public function obtenerPerfilControlador(): PerfilControlador {
    if ($this->perfilControlador === null) {
      $this->perfilControlador = new PerfilControlador(
        $this->obtenerPerfilServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->perfilControlador;
  }

  public function obtenerDisponibilidadRepositorio(): DisponibilidadRepositorioInterface {
    if ($this->disponibilidadRepo === null) {
      $this->disponibilidadRepo = new DisponibilidadRepositorio($this->obtenerConexion());
    }

    return $this->disponibilidadRepo;
  }

  public function obtenerDisponibilidadServicio(): DisponibilidadServicioInterface {
    if ($this->disponibilidadServicio === null) {
      $this->disponibilidadServicio = new DisponibilidadServicio(
        $this->obtenerDisponibilidadRepositorio(),
        $this->obtenerMateriaRepositorio(),
        $this->obtenerGamificacionServicio(),
        $this->obtenerReservaRepositorio()
      );
    }

    return $this->disponibilidadServicio;
  }

  public function obtenerDisponibilidadControlador(): DisponibilidadControlador {
    if ($this->disponibilidadControlador === null) {
      $this->disponibilidadControlador = new DisponibilidadControlador(
        $this->obtenerDisponibilidadServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->disponibilidadControlador;
  }

  public function obtenerBusquedaControlador(): BusquedaControlador {
    if ($this->busquedaControlador === null) {
      $this->busquedaControlador = new BusquedaControlador(
        $this->obtenerDisponibilidadServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->busquedaControlador;
  }

  public function obtenerGamificacionRepositorio(): GamificacionRepositorioInterface {
    if ($this->gamificacionRepo === null) {
      $this->gamificacionRepo = new GamificacionRepositorio($this->obtenerConexion());
    }

    return $this->gamificacionRepo;
  }

  public function obtenerGamificacionServicio(): GamificacionServicioInterface {
    if ($this->gamificacionServicio === null) {
      $this->gamificacionServicio = new GamificacionServicio(
        $this->obtenerGamificacionRepositorio()
      );
    }

    return $this->gamificacionServicio;
  }

  public function obtenerGamificacionControlador(): GamificacionControlador {
    if ($this->gamificacionControlador === null) {
      $this->gamificacionControlador = new GamificacionControlador(
        $this->obtenerGamificacionServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->gamificacionControlador;
  }

  public function obtenerAuditoriaRepositorio(): AuditoriaRepositorioInterface {
    if ($this->auditoriaRepo === null) {
      $this->auditoriaRepo = new AuditoriaRepositorio($this->obtenerConexion());
    }

    return $this->auditoriaRepo;
  }

  public function obtenerAuditoriaServicio(): AuditoriaServicioInterface {
    if ($this->auditoriaServicio === null) {
      $this->auditoriaServicio = new AuditoriaServicio(
        $this->obtenerAuditoriaRepositorio()
      );
    }

    return $this->auditoriaServicio;
  }

  public function obtenerGestionUsuariosServicio(): GestionUsuariosServicioInterface {
    if ($this->gestionUsuariosServicio === null) {
      $this->gestionUsuariosServicio = new GestionUsuariosServicio(
        $this->obtenerUsuarioRepositorio(),
        $this->obtenerTokenRepositorio(),
        $this->obtenerAuditoriaServicio()
      );
    }

    return $this->gestionUsuariosServicio;
  }

  public function obtenerUsuarioAdminControlador(): UsuarioAdminControlador {
    if ($this->usuarioAdminControlador === null) {
      $this->usuarioAdminControlador = new UsuarioAdminControlador(
        $this->obtenerGestionUsuariosServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->usuarioAdminControlador;
  }

  public function obtenerAuditoriaControlador(): AuditoriaControlador {
    if ($this->auditoriaControlador === null) {
      $this->auditoriaControlador = new AuditoriaControlador(
        $this->obtenerAuditoriaServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->auditoriaControlador;
  }

  public function obtenerReservaRepositorio(): ReservaRepositorioInterface {
    if ($this->reservaRepo === null) {
      $this->reservaRepo = new ReservaRepositorio($this->obtenerConexion());
    }

    return $this->reservaRepo;
  }

  public function obtenerReservaServicio(): ReservaServicioInterface {
    if ($this->reservaServicio === null) {
      $reservaRepo = $this->obtenerReservaRepositorio();
      $validadores = [
        new ValidadorDatosReserva(),
        new ValidadorDisponibilidadReserva($this->obtenerUsuarioRepositorio()),
        new ValidadorMateriaMentor(
          $this->obtenerMateriaRepositorio(),
          $this->obtenerMentorMateriaRepositorio()
        ),
        new ValidadorEspacioReserva(
          $this->obtenerEspacioRepositorio(),
          $reservaRepo
        ),
        new ValidadorChoquesHorario($reservaRepo),
        new ValidadorCupoReserva(),
      ];

      $this->reservaServicio = new ReservaServicio(
        $reservaRepo,
        $validadores,
        $this->obtenerGamificacionServicio()
      );
    }

    return $this->reservaServicio;
  }

  public function obtenerReservaControlador(): ReservaControlador {
    if ($this->reservaControlador === null) {
      $this->reservaControlador = new ReservaControlador(
        $this->obtenerReservaServicio(),
        $this->obtenerAutenticacionMiddleware()
      );
    }

    return $this->reservaControlador;
  }
}
