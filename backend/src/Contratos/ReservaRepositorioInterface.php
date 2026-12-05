<?php

namespace App\Contratos;

interface ReservaRepositorioInterface extends
  TransaccionInterface,
  ReservaBloqueoInterface,
  ReservaLecturaRepositorioInterface,
  ReservaEscrituraRepositorioInterface {
}
