import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import ProductoForm from '../pages/admin/ProductoForm';

const mocks = vi.hoisted(() => ({
  guardarProducto: vi.fn(),
  productos: [{
    id: 'LEG-001', nombre: 'Lego Millennium Falcon', categoria: 'Star Wars',
    precio: 169990, stock: 0, stockCritico: 3, descripcion: 'Set coleccionable',
    imagen: '/principal.jpg', imagenes: ['/vista-1.jpg', '/vista-2.jpg', '/vista-3.jpg'],
  }],
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ sesion: { email: 'admin@duoc.cl', rol: 'ADMIN' } }),
}));
vi.mock('../context/ProductosContext', () => ({
  useProductos: () => ({
    productos: mocks.productos,
    guardarProducto: mocks.guardarProducto,
  }),
}));

describe('Pruebas en <ProductoForm />', () => {
  beforeEach(() => {
    mocks.guardarProducto.mockReset().mockResolvedValue({});
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const renderForm = (route = '/admin/producto-form') => render(
    <MemoryRouter initialEntries={[route]}><ProductoForm /></MemoryRouter>
  );

  it('debe renderizar el formulario para nuevo producto', () => {
    renderForm();
    expect(screen.getByRole('heading', { name: /Nuevo Producto/ })).toBeInTheDocument();
  });

  it('conserva imagen principal, galería y stock cero al editar el precio', async () => {
    renderForm('/admin/producto-form?id=LEG-001');
    expect(screen.getByPlaceholderText('10')).toHaveValue(0);
    fireEvent.change(screen.getByPlaceholderText('99990'), { target: { value: '170990' } });
    fireEvent.click(screen.getByRole('button', { name: 'GUARDAR PRODUCTO' }));
    await waitFor(() => expect(mocks.guardarProducto).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'LEG-001', precio: 170990, stock: 0,
        imagen: '/principal.jpg', imagenes: ['/vista-1.jpg', '/vista-2.jpg', '/vista-3.jpg'],
      }), 'LEG-001'
    ));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('¡Producto actualizado en MySQL!'));
  });

  it('reemplaza la galería solamente cuando se cambia explícitamente la imagen', async () => {
    renderForm('/admin/producto-form?id=LEG-001');
    fireEvent.change(screen.getByPlaceholderText('https://...'), { target: { value: '/nueva.jpg' } });
    fireEvent.click(screen.getByRole('button', { name: 'GUARDAR PRODUCTO' }));
    await waitFor(() => expect(mocks.guardarProducto).toHaveBeenCalledWith(
      expect.objectContaining({ imagen: '/nueva.jpg', imagenes: ['/nueva.jpg'] }), 'LEG-001'
    ));
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
  });
});
