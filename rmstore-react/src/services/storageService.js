import { usuariosIniciales } from '../data/mockData';

// Usuarios académicos simulados: NO implementan autenticación de servidor.
// --- USUARIOS ---
export const getUsuariosStorage = () => {
  const users = localStorage.getItem("rmstore_usuarios");
  if (!users) {
    localStorage.setItem("rmstore_usuarios", JSON.stringify(usuariosIniciales));
    return usuariosIniciales;
  }
  return JSON.parse(users);
};

export const saveUsuarioStorage = (usuario) => {
  const usuarios = getUsuariosStorage();
  const index = usuarios.findIndex(u => u.run.toUpperCase() === usuario.run.toUpperCase());

  if (index !== -1) {
    usuarios[index] = { ...usuarios[index], ...usuario };
  } else {
    usuarios.push(usuario);
  }

  localStorage.setItem("rmstore_usuarios", JSON.stringify(usuarios));
  return usuarios;
};

export const deleteUsuarioStorage = (identificador) => {
  const usuarios = getUsuariosStorage().filter(u => u.run !== identificador && u.email !== identificador);
  localStorage.setItem("rmstore_usuarios", JSON.stringify(usuarios));
  return usuarios;
};

