import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import ProtectedRoute from '../components/common/ProtectedRoute';

const mock = vi.hoisted(() => ({ sesion: null }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ sesion: mock.sesion }) }));

const setup = (sesion, rolesPermitidos) => {
  mock.sesion = sesion;
  render(<MemoryRouter initialEntries={['/privado']}><Routes>
    <Route path="/privado" element={<ProtectedRoute rolesPermitidos={rolesPermitidos}>
      <p>Contenido autorizado</p>
    </ProtectedRoute>} />
    <Route path="/login" element={<p>Login</p>} />
    <Route path="/" element={<p>Tienda</p>} />
    <Route path="/admin/pos" element={<p>POS del vendedor</p>} />
  </Routes></MemoryRouter>);
};

describe('ProtectedRoute: autorización de rutas React (no de API)', () => {
  it('sin sesión redirige a login', async () => {
    setup(null, ['ADMIN']);
    expect(await screen.findByText('Login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido autorizado')).not.toBeInTheDocument();
  });
  it('cliente no accede al panel administrativo', async () => {
    setup({ rol: 'CLIENTE' }, ['ADMIN']);
    expect(await screen.findByText('Tienda')).toBeInTheDocument();
    expect(screen.queryByText('Contenido autorizado')).not.toBeInTheDocument();
  });
  it('vendedor no accede a administración exclusiva de ADMIN', async () => {
    setup({ rol: 'VENDEDOR' }, ['ADMIN']);
    expect(await screen.findByText('POS del vendedor')).toBeInTheDocument();
    expect(screen.queryByText('Contenido autorizado')).not.toBeInTheDocument();
  });
  it('vendedor sí accede a funciones compartidas', () => {
    setup({ rol: 'VENDEDOR' }, ['ADMIN', 'VENDEDOR']);
    expect(screen.getByText('Contenido autorizado')).toBeInTheDocument();
  });
  it('administrador sí accede al panel', () => {
    setup({ rol: 'ADMIN' }, ['ADMIN']);
    expect(screen.getByText('Contenido autorizado')).toBeInTheDocument();
  });
});
