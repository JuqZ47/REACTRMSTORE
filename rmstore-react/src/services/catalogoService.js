const API_URL = (import.meta.env.VITE_CATALOGOS_API_URL || '').replace(/\/$/, '');

export async function obtenerCategorias() {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}/api/v1/categorias`);
  } catch {
    throw new Error('No se pudo conectar al microservicio de Catálogos.');
  }
  if (!respuesta.ok) throw new Error(`Catálogos respondió HTTP ${respuesta.status}.`);
  const categorias = await respuesta.json();
  if (!Array.isArray(categorias)) throw new Error('Catálogos devolvió un formato inválido.');
  return categorias;
}
