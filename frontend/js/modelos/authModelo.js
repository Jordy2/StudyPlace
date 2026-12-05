const AuthModelo = {
  async login(correo, password) {
    return await window.API.fetch('auth/login.php', {
      method: 'POST',
      body: { correo, password },
    });
  },

  async registrar(cuerpo) {
    return await window.API.fetch('auth/registro.php', {
      method: 'POST',
      body: cuerpo,
    });
  },
};

window.AuthModelo = AuthModelo;
