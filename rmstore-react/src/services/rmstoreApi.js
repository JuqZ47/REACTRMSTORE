import { leerSesion, SESION_INVALIDA } from './storageService';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function apiRequest(path, { autenticada = false, ...options } = {}) {
  const token = autenticada ? leerSesion()?.token : null;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}/api${path}`, { ...options, headers });
  } catch {
    throw new Error('No se pudo conectar al microservicio de productos. Comprueba que Spring Boot y MySQL estén iniciados.');
  }
  if (!respuesta.ok) {
    if (autenticada && respuesta.status === 401) {
      if (token && leerSesion()?.token === token) window.dispatchEvent(new Event(SESION_INVALIDA));
      throw new Error('Vuelve a iniciar sesión para continuar.');
    }
    const detalle = await respuesta.json().catch(() => ({}));
    throw new Error(detalle.error || `Error HTTP ${respuesta.status} en RMSTORE`);
  }
  return respuesta.status === 204 ? null : respuesta.json();
}
