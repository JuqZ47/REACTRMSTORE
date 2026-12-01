import { apiRequest } from './rmstoreApi';

export const autenticar = (email, contrasena) => apiRequest('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email: email.trim(), contrasena }),
});

export const registrarCliente = (usuario) => apiRequest('/auth/registro', {
  method: 'POST',
  body: JSON.stringify(usuario),
});

const usuarios = '/usuarios';
const rutaUsuario = (id) => `${usuarios}/${encodeURIComponent(id)}`;

export const listarUsuarios = () => apiRequest(usuarios, { autenticada: true });
export const obtenerUsuario = (id) => apiRequest(rutaUsuario(id), { autenticada: true });
export const crearUsuario = (usuario) => apiRequest(usuarios, {
  autenticada: true, method: 'POST', body: JSON.stringify(usuario),
});
export const actualizarUsuario = (id, usuario) => apiRequest(rutaUsuario(id), {
  autenticada: true, method: 'PUT', body: JSON.stringify(usuario),
});
export const eliminarUsuario = (id) => apiRequest(rutaUsuario(id), { autenticada: true, method: 'DELETE' });
