import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setsIniciales } from '../data/mockData';
import { blogsData } from '../data/blogsData';
import Productos from '../pages/public/Productos';
import DetalleProducto from '../pages/public/DetalleProducto';
import DetalleBlog from '../pages/public/DetalleBlog';
import Home from '../pages/public/Home';
import InspireCarousel from '../components/store/InspireCarousel';
import PagoExitoso from '../pages/public/PagoExitoso';
import PagoError from '../pages/public/PagoError';
import Contacto from '../pages/public/Contacto';
import ProductCard from '../components/store/ProductCard';
const m = vi.hoisted(() => ({ productos: [], cargando: false, agregarAlCarrito: vi.fn() }));
vi.mock('../context/ProductosContext', () => ({ useProductos: () => m }));
vi.mock('../context/CartContext', () => ({ useCart: () => m }));
function Ubicacion() { const l = useLocation(); return <output data-testid="ruta">{l.pathname}{l.search}</output>; }
const mount = (ui, path = '/', route = '*') => render(<MemoryRouter initialEntries={[path]}><Ubicacion /><Routes><Route path={route} element={ui} /></Routes></MemoryRouter>);
beforeEach(() => { m.productos = structuredClone(setsIniciales); m.cargando = false; m.agregarAlCarrito.mockReset().mockReturnValue({ exito: true }); });
afterEach(() => { vi.useRealTimers(); cleanup(); });
describe('Catálogo público con datos de RMSTORE', () => {
  it('filtra categoría desde URL, precio y orden; permite agregar el set mostrado', () => {
    mount(<Productos />, '/productos?categoria=Technic');
    expect(screen.getByText(/Ferrari Daytona SP3/)).toBeInTheDocument();
    expect(screen.queryByText(/Castillo de Hogwarts/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }));
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'bajo' } });
    expect(screen.getByText(/Estación de Bomberos/)).toBeInTheDocument();
    expect(screen.queryByText(/Ferrari Daytona SP3/)).not.toBeInTheDocument();
    for (const rango of ['medio', 'alto', 'todos']) fireEvent.change(selects[0], { target: { value: rango } });
    for (const orden of ['menor', 'mayor', 'nombre']) fireEvent.change(selects[1], { target: { value: orden } });
    fireEvent.click(screen.getAllByRole('button', { name: /Añadir al Carrito/ })[0]);
    expect(m.agregarAlCarrito).toHaveBeenCalledWith(expect.stringMatching(/^LEG-/), 1);
    expect(screen.getByText('¡Producto agregado al carrito!')).toBeInTheDocument();
  });
  it('muestra estado vacío al no existir una categoría y no anuncia éxito si falla agregar', () => {
    mount(<Productos />, '/productos?categoria=Desconocida');
    expect(screen.queryByRole('button', { name: /Añadir al Carrito/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Todos' }));
    m.agregarAlCarrito.mockReturnValue({ exito: false });
    fireEvent.click(screen.getAllByRole('button', { name: /Añadir al Carrito/ })[0]);
    expect(screen.queryByText('¡Producto agregado al carrito!')).not.toBeInTheDocument();
  });
  it('la confirmación desaparece al cumplir su duración definida', () => {
    vi.useFakeTimers(); mount(<Productos />);
    fireEvent.click(screen.getAllByRole('button', { name: /Añadir al Carrito/ })[0]);
    act(() => vi.advanceTimersByTime(2500));
    expect(screen.queryByText('¡Producto agregado al carrito!')).not.toBeInTheDocument();
  });
});
describe('Detalle e imágenes', () => {
  it('cambia miniatura, controla cantidad y entrega código y cantidad al carrito', () => {
    mount(<DetalleProducto />, '/detalle-producto/LEG-001', '/detalle-producto/:id');
    fireEvent.click(screen.getByAltText('Miniatura 2'));
    expect(screen.getByAltText(setsIniciales[0].nombre)).toHaveAttribute('src', setsIniciales[0].imagenes[1]);
    fireEvent.click(screen.getByRole('button', { name: '-' }));
    fireEvent.click(screen.getByRole('button', { name: '+' }));
    fireEvent.click(screen.getByRole('button', { name: /AÑADIR AL CARRITO/ }));
    expect(m.agregarAlCarrito).toHaveBeenCalledWith('LEG-001', 2);
  });
  it('distingue carga y producto inexistente', () => {
    m.cargando = true; const r = mount(<DetalleProducto />, '/detalle-producto/NO', '/detalle-producto/:id');
    expect(screen.getByText(/Cargando producto/)).toBeInTheDocument();
    r.unmount(); m.cargando = false; mount(<DetalleProducto />, '/detalle-producto/NO', '/detalle-producto/:id');
    expect(screen.getByText('Producto no encontrado')).toBeInTheDocument();
  });
  it('deshabilita agotados y usa imagen principal si no hay galería', () => {
    m.productos = [{ ...setsIniciales[0], stock: 0, imagenes: [], descripcion: '' }];
    mount(<DetalleProducto />, '/detalle-producto/LEG-001', '/detalle-producto/:id');
    expect(screen.getByRole('button', { name: 'AGOTADO' })).toBeDisabled();
    expect(screen.queryByAltText('Miniatura 1')).not.toBeInTheDocument();
    expect(screen.getByText('Set coleccionable de alta calidad.')).toBeInTheDocument();
  });
  it('tarjeta agotada no dispara callback y permite consultar detalle', () => {
    mount(<ProductCard producto={{ ...setsIniciales[0], stock: 0, imagenes: [] }} onAddToCart={m.agregarAlCarrito} />);
    expect(screen.getByRole('button', { name: /Sin Stock/ })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Ver Detalle' })).toHaveAttribute('href', '/detalle-producto/LEG-001');
  });
});
describe('Home y carruseles', () => {
  it('cambia pestañas, spotlight y categoría usando eventos reales de React', () => {
    mount(<Home />);
    for (const tab of ['Marvel', 'Vehículos', 'Star Wars', 'Botánica & Icons', 'Novedades']) fireEvent.click(screen.getByRole('button', { name: tab, exact: true }));
    fireEvent.click(screen.getByRole('button', { name: /Hogwarts/i }));
    expect(screen.getByRole('link', { name: /Ver Set/i })).toHaveAttribute('href', '/detalle-producto/LEG-003');
    fireEvent.click(screen.getByRole('button', { name: /Ferrari/i }));
    fireEvent.click(screen.getByText('City', { selector: '.quick-cat-item span' }));
    expect(screen.getByTestId('ruta')).toHaveTextContent('/productos?categoria=City');
  });
  it('avanza y retrocede hero y respeta la transición temporizada', () => {
    vi.useFakeTimers(); mount(<Home />);
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    act(() => vi.advanceTimersByTime(350));
    expect(screen.getByText('SÚPER HISTORIA')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    act(() => vi.advanceTimersByTime(350));
    expect(screen.getByText('TE ACOMPAÑE')).toBeInTheDocument();
  });
  it('InspireCarousel avanza en su intervalo y permite seleccionar una diapositiva', () => {
    vi.useFakeTimers(); const r = mount(<InspireCarousel />);
    expect(screen.getByText('Mundo de Coleccionistas')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(3500));
    expect(screen.getByText('Construye Sin Límites')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ir a diapositiva 1' }));
    expect(screen.getByText('Mundo de Coleccionistas')).toBeInTheDocument();
    r.unmount(); expect(vi.getTimerCount()).toBe(0);
  });
});
describe('Contenido y resultados de pago', () => {
  it.each([String(blogsData[0].id), blogsData[0].slug])('abre un blog por identificador %s', (id) => {
    mount(<DetalleBlog />, `/blogs/${id}`, '/blogs/:id');
    expect(screen.getByRole('heading', { name: blogsData[0].titulo })).toBeInTheDocument();
    expect(screen.getByText(blogsData[0].contenido[0])).toBeInTheDocument();
  });
  it('informa blog inexistente y enlaza al listado', () => {
    mount(<DetalleBlog />, '/blogs/no-existe', '/blogs/:id');
    expect(screen.getByText('Blog no encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver a Blogs/ })).toHaveAttribute('href', '/blogs');
  });
  it('envía contacto sin recargar la SPA', () => {
    mount(<Contacto />);
    fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Cliente RMSTORE' } });
    fireEvent.change(screen.getByPlaceholderText('correo@ejemplo.com'), { target: { value: 'cliente@gmail.com' } });
    fireEvent.change(screen.getByPlaceholderText('Escribe tu consulta aquí...'), { target: { value: 'Consulta sobre mi pedido' } });
    const event = new Event('submit', { bubbles: true, cancelable: true });
    screen.getByRole('button', { name: 'Enviar Mensaje' }).closest('form').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
  it('compra exitosa exige orden y muestra el total antes de volver a tienda', () => {
    const r = mount(<PagoExitoso />); expect(screen.getByText('No hay información de orden.')).toBeInTheDocument(); r.unmount();
    mount(<PagoExitoso />, { pathname: '/pago-exitoso', state: { orden: { numOrden: 'RM-1', total: 169990, cliente: { nombre: 'Cliente', email: 'cliente@gmail.com', direccion: 'Calle 123', comuna: 'Santiago' } } } });
    expect(screen.getByText(/169.990/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a la Tienda' }));
    expect(screen.getByTestId('ruta')).toHaveTextContent('/');
  });
  it.each([undefined, { numOrden: 'RM-2' }])('pago rechazado permite reintentar con o sin orden', (orden) => {
    mount(<PagoError />, { pathname: '/pago-error', state: { orden } });
    expect(screen.getByText(/No se pudo realizar el pago/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'VOLVER A REALIZAR EL PAGO' }));
    expect(screen.getByTestId('ruta')).toHaveTextContent('/checkout');
  });
});
