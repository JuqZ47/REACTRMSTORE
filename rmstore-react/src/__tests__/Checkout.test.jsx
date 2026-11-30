import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Checkout from '../pages/public/Checkout';

const mocks = vi.hoisted(() => ({
  carrito: [], descontarStock: vi.fn(), recargar: vi.fn(), vaciarCarrito: vi.fn(),
}));
vi.mock('../context/CartContext', () => ({
  useCart: () => ({ carrito: mocks.carrito, totalFinal: 169990, vaciarCarrito: mocks.vaciarCarrito }),
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ sesion: { nombre: 'Cliente de prueba', email: 'cliente@example.org' } }),
}));
vi.mock('../context/ProductosContext', () => ({
  useProductos: () => ({ descontarStock: mocks.descontarStock, recargar: mocks.recargar }),
}));

describe('Pruebas en <Checkout />', () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.carrito = [];
    mocks.descontarStock.mockReset().mockResolvedValue([]);
    mocks.recargar.mockReset().mockResolvedValue([]);
    mocks.vaciarCarrito.mockReset();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  const renderCheckout = () => render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/pago-error" element={<p>Pago rechazado de prueba</p>} />
        <Route path="/pago-exitoso" element={<p>Compra confirmada de prueba</p>} />
      </Routes>
    </MemoryRouter>
  );
  const prepareCart = () => {
    mocks.carrito = [{ id: 'LEG-001', nombre: 'Millennium Falcon', precio: 169990, cant: 1 }];
    renderCheckout();
  };
  const address = (value) => fireEvent.change(
    screen.getByPlaceholderText(/Los Crisantemos/), { target: { value } }
  );

  it('debe renderizar la vista vacía de checkout', () => {
    renderCheckout();
    expect(screen.getByText(/Tu carrito está vacío/)).toBeInTheDocument();
  });

  it('un pago rechazado no solicita descuento ni vacía el carrito', async () => {
    prepareCart();
    address('error de prueba');
    fireEvent.click(screen.getByRole('button', { name: /Pagar ahora/ }));
    expect(await screen.findByText('Pago rechazado de prueba')).toBeInTheDocument();
    expect(mocks.descontarStock).not.toHaveBeenCalled();
    expect(mocks.vaciarCarrito).not.toHaveBeenCalled();
    expect(localStorage.getItem('rmstore_ventas')).toBeNull();
  });

  it('espera confirmación de API, impide doble clic y recién entonces completa la compra', async () => {
    let confirm;
    mocks.descontarStock.mockImplementation(() => new Promise(resolve => { confirm = resolve; }));
    prepareCart();
    address('Direccion de prueba 123');
    const pay = screen.getByRole('button', { name: /Pagar ahora/ });
    fireEvent.click(pay);
    fireEvent.click(pay);
    expect(pay).toBeDisabled();
    expect(mocks.descontarStock).toHaveBeenCalledExactlyOnceWith(mocks.carrito);
    expect(mocks.vaciarCarrito).not.toHaveBeenCalled();
    expect(localStorage.getItem('rmstore_ventas')).toBeNull();
    await act(async () => confirm([]));
    expect(await screen.findByText('Compra confirmada de prueba')).toBeInTheDocument();
    expect(mocks.vaciarCarrito).toHaveBeenCalledTimes(1);
    expect(JSON.parse(localStorage.getItem('rmstore_ventas'))).toHaveLength(1);
  });

  it('si API rechaza por stock, conserva carrito y no registra una venta', async () => {
    mocks.descontarStock.mockRejectedValue(new Error('Stock insuficiente'));
    prepareCart();
    address('Direccion de prueba 123');
    fireEvent.click(screen.getByRole('button', { name: /Pagar ahora/ }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('Stock insuficiente'));
    await waitFor(() => expect(screen.getByRole('button', { name: /Pagar ahora/ })).toBeEnabled());
    expect(mocks.recargar).toHaveBeenCalledTimes(1);
    expect(mocks.vaciarCarrito).not.toHaveBeenCalled();
    expect(localStorage.getItem('rmstore_ventas')).toBeNull();
    expect(screen.queryByText('Compra confirmada de prueba')).not.toBeInTheDocument();
  });
});
