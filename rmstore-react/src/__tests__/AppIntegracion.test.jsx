import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../App';
import { setsIniciales } from '../data/mockData';
beforeEach(() => {
  sessionStorage.clear(); localStorage.clear();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => structuredClone(setsIniciales) }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it.each([
  ['/', /QUE LA FUERZA/], ['/productos', /Catálogo Completo/], ['/categorias', /Catálogo Completo/],
  ['/carrito', /Carrito de Compras/], ['/login', /INICIAR SESIÓN/i], ['/registro', /REGISTRO DE USUARIO/],
  ['/contacto', /^Contacto$/], ['/nosotros', /Nosotros/i], ['/blogs', /Blog/i],
])('App integra proveedores y ruta %s', async (ruta, titulo) => {
  window.history.replaceState({}, '', ruta); render(<App />);
  expect((await screen.findAllByRole('heading', { name: titulo })).length).toBeGreaterThan(0);
});
it('App protege el dashboard de un visitante', async () => {
  window.history.replaceState({}, '', '/admin'); render(<App />);
  expect(await screen.findByPlaceholderText('correo@dominio.cl')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/login');
});

it('solicita sesión al pagar y conserva el carrito al regresar a checkout', async () => {
  const producto = { ...setsIniciales[0], cant: 1 };
  localStorage.setItem('rmstore_carrito', JSON.stringify([producto]));
  const json = (data) => ({ ok: true, status: 200, json: async () => data });
  fetch.mockImplementation(async (ruta) => {
    if (ruta === '/api/auth/login') return json({
      usuario: { id: 2, nombre: 'Cliente', email: 'cliente@gmail.com', rol: 'CLIENTE' },
      token: 'jwt-cliente', expiraEn: new Date(Date.now() + 60_000).toISOString(),
    });
    return json(ruta === '/api/productos' ? setsIniciales : []);
  });
  window.history.replaceState({}, '', '/carrito');
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'PAGAR AHORA' }));
  expect(await screen.findByText(/Inicia sesión para confirmar tu pedido/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/Correo Electrónico/), { target: { value: 'cliente@gmail.com' } });
  fireEvent.change(screen.getByLabelText('Contraseña *'), { target: { value: 'clave123' } });
  fireEvent.click(screen.getByRole('button', { name: 'INGRESAR' }));
  expect(await screen.findByRole('heading', { name: 'Carrito de compra' })).toBeInTheDocument();
  expect(window.location.pathname).toBe('/checkout');
  expect(screen.getByText(producto.nombre)).toBeInTheDocument();
  expect(fetch.mock.calls.some(([ruta]) => ruta.endsWith('/descontar-stock'))).toBe(false);
});

it('la vitrina de S3 abre el catálogo y oculta las acciones de la tienda completa', async () => {
  vi.stubEnv('MODE', 'vitrina');
  window.history.replaceState({}, '', '/login');
  render(<App />);
  expect(await screen.findByRole('heading', { name: /Catálogo Completo/ })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: setsIniciales[0].nombre })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Iniciar sesión/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Añadir al Carrito/ })).not.toBeInTheDocument();
});
