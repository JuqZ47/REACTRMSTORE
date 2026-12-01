import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import DashboardAdmin from '../pages/admin/DashboardAdmin';
import { listarUsuarios } from '../services/usuarioService';

vi.mock('../services/usuarioService', () => ({
  listarUsuarios: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    sesion: { email: 'admin@duoc.cl', rol: 'ADMINISTRADOR' }
  })
}));


vi.mock('../context/ProductosContext', () => ({
  useProductos: () => ({
    productos: [{ id: 'LEG-001', codigo: 'LEG-001', nombre: 'Lego Millennium Falcon', categoria: 'Star Wars', precio: 169990, stock: 5, stockCritico: 3, imagen: 'https://example.org/image.png', imagenes: [] }],
    cargando: false,
    guardarProducto: vi.fn(), borrarProducto: vi.fn(), descontarStock: vi.fn(), recargar: vi.fn(),
  }),
}));

describe('Pruebas en <DashboardAdmin />', () => {
  it('debe renderizar las métricas, el total de cuentas del backend y el correo', async () => {
    render(
      <BrowserRouter>
        <DashboardAdmin />
      </BrowserRouter>
    );

    expect(screen.getByText(/TOTAL PRODUCTOS/i)).toBeInTheDocument();
    expect(screen.getByText(/STOCK CRÍTICO/i)).toBeInTheDocument();
    expect(screen.getByText(/USUARIOS REGISTRADOS/i)).toBeInTheDocument();
    expect(screen.getByText(/admin@duoc.cl/i)).toBeInTheDocument();
    expect(await screen.findByText('2')).toBeInTheDocument();
  });

  it('explica si el total de cuentas no está disponible', async () => {
    listarUsuarios.mockRejectedValueOnce(new Error('Sesión expirada'));
    render(<BrowserRouter><DashboardAdmin /></BrowserRouter>);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Sesión expirada'));
  });
});
