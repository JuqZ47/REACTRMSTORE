import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { autenticar } from '../services/usuarioService';
import { leerSesion, SESION_INVALIDA } from '../services/storageService';

vi.mock('../services/usuarioService', () => ({ autenticar: vi.fn() }));

function Prueba() {
  const { sesion, iniciarSesion, cerrarSesion } = useAuth();
  return <>
    <span>{sesion ? `${sesion.nombre} ${sesion.rol}` : 'Sin sesión'}</span>
    <button onClick={() => iniciarSesion('vendedor@gmail.com', 'clave123')}>Ingresar</button>
    <button onClick={cerrarSesion}>Salir</button>
  </>;
}

beforeEach(() => {
  sessionStorage.clear();
  vi.resetAllMocks();
  autenticar.mockResolvedValue({
    usuario: { id: 2, run: '111111111', nombre: 'Vendedora', email: 'vendedor@gmail.com', rol: 'VENDEDOR' },
    token: 'token-de-prueba',
    expiraEn: new Date(Date.now() + 60_000).toISOString(),
  });
});

it('inicia sin sesión y guarda el rol y el JWT emitidos por el backend', async () => {
  render(<AuthProvider><Prueba /></AuthProvider>);
  expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Ingresar'));
  expect(await screen.findByText('Vendedora VENDEDOR')).toBeInTheDocument();
  expect(autenticar).toHaveBeenCalledWith('vendedor@gmail.com', 'clave123');
  expect(leerSesion()).toMatchObject({ id: 2, token: 'token-de-prueba', rol: 'VENDEDOR' });
  expect(leerSesion()).not.toHaveProperty('contrasena');
});

it('conserva el estado de visitante al fallar el login', async () => {
  autenticar.mockRejectedValueOnce(new Error('Credenciales inválidas'));
  render(<AuthProvider><Prueba /></AuthProvider>);
  await act(async () => fireEvent.click(screen.getByText('Ingresar')));
  expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  expect(leerSesion()).toBeNull();
});

it.each(['cierre manual', 'sesión invalidada en la API'])('limpia la sesión por %s', async (caso) => {
  render(<AuthProvider><Prueba /></AuthProvider>);
  fireEvent.click(screen.getByText('Ingresar'));
  await screen.findByText('Vendedora VENDEDOR');
  if (caso === 'cierre manual') fireEvent.click(screen.getByText('Salir'));
  else act(() => window.dispatchEvent(new Event(SESION_INVALIDA)));
  expect(screen.getByText('Sin sesión')).toBeInTheDocument();
  expect(leerSesion()).toBeNull();
});
