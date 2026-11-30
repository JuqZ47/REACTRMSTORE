import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import AdminLayout from '../components/admin/AdminLayout';
import DashboardAdmin from '../pages/admin/DashboardAdmin';
import { setsIniciales } from '../data/mockData';
const m = vi.hoisted(() => ({ sesion: null, cerrarSesion: vi.fn(), cartCount: 0, productos: [] }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => m }));
vi.mock('../context/CartContext', () => ({ useCart: () => m }));
vi.mock('../context/ProductosContext', () => ({ useProductos: () => m }));
function Ruta() { const l = useLocation(); return <output data-testid="ruta">{l.pathname}{l.search}</output>; }
const mount = (node, path = '/') => render(<MemoryRouter initialEntries={[path]}><Ruta />{node}</MemoryRouter>);
beforeEach(() => { localStorage.clear(); m.sesion = null; m.cartCount = 0; m.productos = structuredClone(setsIniciales); m.cerrarSesion.mockReset(); });
afterEach(() => cleanup());
describe('Navegación pública y por rol', () => {
  it('abre el menú móvil, selecciona categoría y cierra el menú al navegar', () => {
    mount(<Navbar />);
    const toggle = screen.getByRole('button', { name: 'Toggle navigation' });
    fireEvent.click(toggle); expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.mouseEnter(screen.getByRole('link', { name: 'Productos' }).closest('li'));
    fireEvent.click(screen.getByRole('button', { name: 'Star Wars' }));
    expect(screen.getByTestId('ruta')).toHaveTextContent('/productos?categoria=Star%20Wars');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.mouseLeave(screen.getByRole('link', { name: 'Productos' }).closest('li'));
    for (const name of ['Nosotros', 'Blogs', 'Contacto', 'Iniciar sesión', 'Registrar', 'Home']) fireEvent.click(screen.getByRole('link', { name }));
    expect(screen.getByTestId('ruta')).toHaveTextContent('/');
  });
  it.each(['ADMIN', 'ADMINISTRADOR', 'VENDEDOR', 'CLIENTE'])('muestra las opciones correspondientes a %s', (rol) => {
    m.sesion = { email: 'persona@gmail.com', rol }; m.cartCount = 2;
    mount(<Navbar />, '/productos');
    expect(screen.getByText('persona')).toBeInTheDocument();
    if (rol === 'CLIENTE') expect(screen.queryByText(/Panel Admin|Panel Vendedor/)).not.toBeInTheDocument();
    else expect(screen.getByRole('link', { name: rol === 'VENDEDOR' ? 'Panel Vendedor' : 'Panel Admin' })).toHaveAttribute('href', rol === 'VENDEDOR' ? '/admin/pos' : '/admin');
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(m.cerrarSesion).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('ruta')).toHaveTextContent('/');
  });
  it('admite sesión heredada y contador de carrito derivado', () => {
    m.sesion = { usuario: { correo: 'legado@duoc.cl', nombre: 'Legado', rol: 'ADMIN' } };
    m.cartCount = undefined; m.carrito = [{ id: 'LEG-001' }];
    mount(<Navbar />); expect(screen.getByText('Legado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Carrito/ })).toHaveTextContent('1');
  });
  it('Footer conserva los enlaces comerciales y datos de contacto', () => {
    mount(<Footer />);
    expect(screen.getAllByRole('link').length).toBeGreaterThan(3);
    expect(screen.getByTitle('Instagram')).toHaveAttribute('href', 'https://www.instagram.com');
    expect(screen.getByTitle('Instagram')).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
describe('Layout administrativo y estadísticas', () => {
  it.each(['dashboard', 'pos', 'productos', 'usuarios'])('renderiza Outlet y estado activo %s con cierre de sesión', (activo) => {
    m.sesion = { email: 'admin@duoc.cl', rol: 'ADMIN' };
    render(<MemoryRouter initialEntries={['/admin']}><Ruta /><Routes><Route element={<AdminLayout activo={activo} />}><Route path="/admin" element={<h1>Contenido administrativo</h1>} /></Route><Route path="/login" element={<p>Acceso</p>} /></Routes></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Contenido administrativo' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar Sesión' }));
    expect(m.cerrarSesion).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Acceso')).toBeInTheDocument();
  });
  it('dashboard cuenta umbral predeterminado y explícito', () => {
    m.productos = [{ ...setsIniciales[0], stock: 3, stockCritico: undefined }, { ...setsIniciales[1], stock: 5, stockCritico: 2 }];
    mount(<DashboardAdmin />);
    expect(screen.getByText('TOTAL PRODUCTOS').nextElementSibling).toHaveTextContent('2');
    expect(screen.getByText('STOCK CRÍTICO / AGOTADO').nextElementSibling).toHaveTextContent('1');
  });
});
