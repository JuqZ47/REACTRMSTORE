import { beforeEach, expect, it } from 'vitest';
import { eliminarSesion, guardarSesion, leerSesion } from '../services/storageService';

beforeEach(() => sessionStorage.clear());

it('recupera una sesión vigente y permite cerrar la sesión', () => {
  const sesion = { id: 1, token: 'jwt-de-prueba', expiraEn: new Date(Date.now() + 60_000).toISOString() };
  guardarSesion(sesion);
  expect(leerSesion()).toEqual(sesion);
  eliminarSesion();
  expect(leerSesion()).toBeNull();
});

it.each([
  JSON.stringify({ email: 'admin@duoc.cl', rol: 'ADMIN' }),
  JSON.stringify({ token: 'vencido', expiraEn: '2000-01-01T00:00:00Z' }),
  'estado corrupto',
])('ignora sesiones inválidas del navegador', (valor) => {
  sessionStorage.setItem('rmstore_sesion_activa', valor);
  expect(leerSesion()).toBeNull();
});
