import { apiRequest } from './rmstoreApi';

const productos = '/productos';
const rutaProducto = (id) => `${productos}/${encodeURIComponent(id)}`;

export const obtenerProductos = () => apiRequest(productos);
export const obtenerProducto = (id) => apiRequest(rutaProducto(id));
export const crearProducto = (producto) => apiRequest(productos, {
  autenticada: true, method: 'POST', body: JSON.stringify(producto),
});
export const actualizarProducto = (id, producto) => apiRequest(rutaProducto(id), {
  autenticada: true, method: 'PUT', body: JSON.stringify(producto),
});
export const eliminarProducto = (id) => apiRequest(rutaProducto(id), { autenticada: true, method: 'DELETE' });
export const descontarStockProductos = (items) => apiRequest('/productos/descontar-stock', {
  autenticada: true,
  method: 'POST',
  body: JSON.stringify({ items: items.map(item => ({ id: item.id, cantidad: item.cant ?? item.cantidad })) }),
});
