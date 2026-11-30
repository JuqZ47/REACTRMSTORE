import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import Carrito from '../pages/public/Carrito';
const m = vi.hoisted(() => ({ carrito: [], cambiarCantidad: vi.fn(), eliminarDelCarrito: vi.fn(), aplicarCupon: vi.fn(), subtotal: 339980, totalFinal: 305982, montoDescuento: 33998, descuentoActivo: .1, sesion: null }));
vi.mock('../context/CartContext', () => ({ useCart: () => m }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => m }));
function Ruta() { return <output data-testid="ruta">{useLocation().pathname}</output>; }
const mount = () => render(<MemoryRouter initialEntries={['/carrito']}><Ruta /><Carrito /></MemoryRouter>);
beforeEach(() => {
  vi.clearAllMocks(); m.sesion = null;
  m.carrito = [{ id: 'LEG-001', nombre: 'Millennium Falcon', cant: 2, precio: 169990 }];
  m.aplicarCupon.mockReturnValue({ exito: true, mensaje: 'Cupón aplicado' });
});
it('muestra importes y ejecuta sumar, restar, quitar y cupón', () => {
  mount(); expect(screen.getByText('$305.982')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: '+' })); expect(m.cambiarCantidad).toHaveBeenLastCalledWith('LEG-001', 3);
  fireEvent.click(screen.getByRole('button', { name: '-' })); expect(m.cambiarCantidad).toHaveBeenLastCalledWith('LEG-001', 1);
  fireEvent.click(screen.getByTitle('Quitar')); expect(m.eliminarDelCarrito).toHaveBeenCalledWith('LEG-001');
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' })); expect(m.aplicarCupon).not.toHaveBeenCalled();
  fireEvent.change(screen.getByPlaceholderText('Ej: LEGOVIP'), { target: { value: 'LEGOVIP' } });
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' })); expect(screen.getByText('Cupón aplicado')).toBeInTheDocument();
  m.aplicarCupon.mockReturnValue({ exito: false, mensaje: 'Cupón inválido' });
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' })); expect(screen.getByText('Cupón inválido')).toHaveClass('text-danger');
});
it.each(['Continuar como Invitado', 'Iniciar Sesión'])('comprador anónimo elige %s', (opcion) => {
  mount(); fireEvent.click(screen.getByRole('button', { name: 'PAGAR AHORA' }));
  expect(screen.getByText('¿Cómo deseas continuar?')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: opcion }));
  expect(screen.getByTestId('ruta')).toHaveTextContent(opcion.includes('Invitado') ? '/checkout' : '/login');
});
it('puede cerrar el diálogo y un usuario autenticado accede al checkout', () => {
  m.sesion = { email: 'cliente@gmail.com' }; mount();
  fireEvent.click(screen.getByRole('button', { name: 'PAGAR AHORA' }));
  expect(screen.getByTestId('ruta')).toHaveTextContent('/checkout');
});
