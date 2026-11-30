import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../App';
import { setsIniciales } from '../data/mockData';
beforeEach(() => {
  sessionStorage.clear(); localStorage.clear();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => structuredClone(setsIniciales) }));
});
afterEach(() => vi.unstubAllGlobals());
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
