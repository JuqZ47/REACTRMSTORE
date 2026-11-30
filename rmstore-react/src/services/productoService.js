// Catálogo y stock tienen una sola fuente de verdad: la API Spring Boot.
// Vite redirige /api al puerto 8081 durante desarrollo.
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function apiRequest(path, options = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}/api/productos${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('No se pudo conectar al microservicio de productos. Comprueba que Spring Boot y MySQL estén iniciados.');
  }
  if (!respuesta.ok) {
    const detalle = await respuesta.json().catch(() => ({}));
    throw new Error(detalle.error || `Error HTTP ${respuesta.status} al consultar productos`);
  }
  return respuesta.status === 204 ? null : respuesta.json();
}

export const obtenerProductos = () => apiRequest('');
export const obtenerProducto = (id) => apiRequest(`/${encodeURIComponent(id)}`);
export const crearProducto = (producto) => apiRequest('', { method: 'POST', body: JSON.stringify(producto) });
export const actualizarProducto = (id, producto) =>
  apiRequest(`/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(producto) });
export const eliminarProducto = (id) => apiRequest(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const descontarStockProductos = (items) => apiRequest('/descontar-stock', {
  method: 'POST',
  body: JSON.stringify({ items: items.map(item => ({ id: item.id, cantidad: item.cant ?? item.cantidad })) }),
});
