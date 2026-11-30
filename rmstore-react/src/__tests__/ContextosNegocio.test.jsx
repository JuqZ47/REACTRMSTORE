import React from 'react';
import { act, render, renderHook, screen, waitFor, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider, useCart } from '../context/CartContext';
import { ProductosProvider, useProductos } from '../context/ProductosContext';

const api = vi.hoisted(() => ({ obtenerProductos: vi.fn(), crearProducto: vi.fn(), actualizarProducto: vi.fn(), eliminarProducto: vi.fn(), descontarStockProductos: vi.fn() }));
vi.mock('../services/productoService', () => api);
const catalogos = vi.hoisted(() => ({ obtenerCategorias: vi.fn() }));
vi.mock('../services/catalogoService', () => catalogos);
const producto = { id: 'LEG-001', codigo: 'LEG-001', nombre: 'Lego Star Wars - Millennium Falcon', precio: 169990, stock: 3, categoria: 'Star Wars', imagen: '/falcon.jpg' };
beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  api.obtenerProductos.mockResolvedValue([{ ...producto }]);
  catalogos.obtenerCategorias.mockResolvedValue([{ id: 1, nombre: 'Star Wars' }, { id: 2, nombre: 'Technic' }]);
  vi.spyOn(window, 'alert').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());
const wrapper = ({ children }) => <ProductosProvider><CartProvider>{children}</CartProvider></ProductosProvider>;
async function carrito() {
  const hook = renderHook(() => ({ cart: useCart(), catalogo: useProductos() }), { wrapper });
  await waitFor(() => expect(hook.result.current.catalogo.cargando).toBe(false));
  return hook;
}
describe('Carrito con contexto de productos real y API aislada', () => {
  it('calcula importes exactos, acumula ítems y aplica LEGOVIP sin descontar existencias', async () => {
    const { result } = await carrito();
    act(() => result.current.cart.agregarAlCarrito('LEG-001', 1));
    act(() => result.current.cart.agregarAlCarrito('LEG-001', 1));
    expect(result.current.cart.subtotal).toBe(339980);
    act(() => result.current.cart.aplicarCupon(' legovip '));
    expect(result.current.cart.montoDescuento).toBe(33998);
    expect(result.current.cart.totalFinal).toBe(305982);
    expect(result.current.catalogo.productos[0].stock).toBe(3);
    expect(api.descontarStockProductos).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('rmstore_carrito'))[0].cant).toBe(2);
  });
  it('rechaza inexistentes, exceso de stock y cupón inválido sin mutar carrito', async () => {
    const { result } = await carrito();
    act(() => expect(result.current.cart.agregarAlCarrito('NO-EXISTE')).toMatchObject({ exito: false }));
    act(() => result.current.cart.agregarAlCarrito('LEG-001', 3));
    act(() => expect(result.current.cart.agregarAlCarrito('LEG-001')).toMatchObject({ exito: false }));
    act(() => result.current.cart.cambiarCantidad('LEG-001', 4));
    expect(result.current.cart.cartCount).toBe(3);
    expect(result.current.cart.aplicarCupon('OTRO').exito).toBe(false);
    expect(result.current.cart.totalFinal).toBe(509970);
  });
  it('modifica, retira y vacía sin llamar a la API de inventario; restaura persistencia', async () => {
    localStorage.setItem('rmstore_carrito', JSON.stringify([{ ...producto, cant: 1 }]));
    const { result } = await carrito();
    expect(result.current.cart.cartCount).toBe(1);
    act(() => result.current.cart.cambiarCantidad('LEG-001', 2));
    expect(result.current.cart.totalFinal).toBe(339980);
    act(() => result.current.cart.cambiarCantidad('LEG-001', 0));
    expect(result.current.cart.carrito).toEqual([]);
    act(() => result.current.cart.agregarAlCarrito('LEG-001'));
    act(() => result.current.cart.eliminarDelCarrito('LEG-001'));
    act(() => result.current.cart.vaciarCarrito());
    expect(result.current.cart.totalFinal).toBe(0);
    expect(result.current.catalogo.productos[0].stock).toBe(3);
    expect(api.descontarStockProductos).not.toHaveBeenCalled();
  });
  it('permite cerrar el aviso de confirmación', async () => {
    const { result } = await carrito();
    act(() => result.current.cart.agregarAlCarrito('LEG-001'));
    expect(screen.getByText('¡Producto agregado al carrito!')).toBeInTheDocument();
    fireEvent.click(document.querySelector('.btn-close'));
    expect(screen.queryByText('¡Producto agregado al carrito!')).not.toBeInTheDocument();
  });
});
describe('ProductosProvider con cliente HTTP simulado', () => {
  const provider = ({ children }) => <ProductosProvider>{children}</ProductosProvider>;
  it('expone loading, catálogo y creación/edición/eliminación consistentes', async () => {
    const { result } = renderHook(() => useProductos(), { wrapper: provider });
    expect(result.current.cargando).toBe(true);
    await waitFor(() => expect(result.current.productos).toHaveLength(1));
    expect(result.current.categorias).toEqual(['Star Wars', 'Technic']);
    const nuevo = { ...producto, id: 'LEG-002', nombre: 'Lego Technic - Ferrari Daytona SP3' };
    api.crearProducto.mockResolvedValue(nuevo);
    api.obtenerProductos.mockResolvedValue([producto, nuevo]);
    await act(async () => result.current.guardarProducto(nuevo));
    expect(result.current.productos[1]).toEqual(nuevo);
    api.actualizarProducto.mockResolvedValue({ ...nuevo, stock: 0 });
    api.obtenerProductos.mockResolvedValue([producto, { ...nuevo, stock: 0 }]);
    await act(async () => result.current.guardarProducto({ ...nuevo, stock: 0 }, 'LEG-002'));
    expect(result.current.productos[1].stock).toBe(0);
    api.obtenerProductos.mockResolvedValue([producto]);
    await act(async () => result.current.borrarProducto('LEG-002'));
    expect(api.eliminarProducto).toHaveBeenCalledWith('LEG-002');
    expect(result.current.productos).toHaveLength(1);
  });
  it('aplica el stock devuelto y mantiene el resultado si falla la recarga posterior', async () => {
    const { result } = renderHook(() => useProductos(), { wrapper: provider });
    await waitFor(() => expect(result.current.productos).toHaveLength(1));
    api.descontarStockProductos.mockResolvedValue([{ ...producto, stock: 1 }]);
    api.obtenerProductos.mockRejectedValue(new Error('Recarga sin conexión'));
    await act(async () => result.current.descontarStock([{ id: 'LEG-001', cant: 2 }]));
    expect(result.current.productos[0].stock).toBe(1);
    expect(result.current.error).toBe('Recarga sin conexión');
  });
  it('muestra error de conexión y el usuario puede reintentar', async () => {
    api.obtenerProductos.mockRejectedValueOnce(new Error('Servidor desconectado'));
    render(<ProductosProvider><p>Tienda</p></ProductosProvider>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Servidor desconectado');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
  it('propaga el error de CRUD y conserva el catálogo previo', async () => {
    const { result } = renderHook(() => useProductos(), { wrapper: provider });
    await waitFor(() => expect(result.current.productos).toHaveLength(1));
    api.crearProducto.mockRejectedValue(new Error('Código duplicado'));
    await act(async () => { await expect(result.current.guardarProducto(producto)).rejects.toThrow('Código duplicado'); });
    expect(result.current.productos).toEqual([producto]);
  });
  it('conserva categorías del inventario cuando Catálogos falla y muestra el motivo', async () => {
    catalogos.obtenerCategorias.mockRejectedValue(new Error('Catálogos desconectado'));
    const { result } = renderHook(() => useProductos(), { wrapper: provider });
    await waitFor(() => expect(result.current.errorCatalogos).toBe('Catálogos desconectado'));
    expect(result.current.categorias).toEqual(['Star Wars']);
    expect(screen.getByRole('status')).toHaveTextContent('Catálogos desconectado');
  });
});
