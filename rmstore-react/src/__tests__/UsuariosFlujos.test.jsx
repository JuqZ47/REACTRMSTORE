import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Registro from '../pages/public/Registro';
import UsuarioForm from '../pages/admin/UsuarioForm';
import UsuariosLista from '../pages/admin/UsuariosLista';
import { regionesYComunas } from '../data/mockData';
import { guardarSesion } from '../services/storageService';

const sesion = { id: 1, rol: 'ADMIN', email: 'admin@duoc.cl' };
const vendedor = { id: 2, nombre: 'Vendedora', apellidos: 'Prueba', run: '222222222',
  email: 'vendedor@gmail.com', rol: 'VENDEDOR', region: regionesYComunas[0].region,
  comuna: regionesYComunas[0].comunas[0], direccion: 'Dirección de prueba' };
const admin = { ...sesion, nombre: 'Administrador', apellidos: 'RMSTORE', run: null };

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ sesion, cerrarSesion: vi.fn() }) }));

function Ruta() { return <output data-testid="ruta">{useLocation().pathname}</output>; }
const mount = (ui, path = '/') => render(<MemoryRouter initialEntries={[path]}><Ruta />{ui}</MemoryRouter>);
const change = (input, value) => fireEvent.change(input, { target: { value } });
const field = (label) => screen.getByText(label, { selector: 'label' }).parentElement.querySelector('input,select');
const submit = (name) => fireEvent.submit(screen.getByRole('button', { name }).closest('form'));
const respuesta = (status, body) => ({ ok: status < 400, status, json: async () => body });
let fetchApi;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  guardarSesion({ ...sesion, token: 'jwt-admin', expiraEn: new Date(Date.now() + 60_000).toISOString() });
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  fetchApi = vi.fn(async (ruta, { method = 'GET' }) => {
    if (method === 'GET') return respuesta(200, ruta.endsWith('/2') ? vendedor : [admin, vendedor]);
    return respuesta(method === 'DELETE' ? 204 : 201, {});
  });
  vi.stubGlobal('fetch', fetchApi);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function registroValido() {
  const datos = { run: '111111111', nombre: 'Cliente', apellidos: 'RMSTORE',
    email: 'registro@gmail.com', pass: 'lego123', passConfirm: 'lego123', regionIdx: '0',
    comuna: regionesYComunas[0].comunas[0], direccion: 'Dirección de prueba' };
  for (const [id, value] of Object.entries(datos)) change(document.getElementById(id), value);
}

describe('Registro de clientes', () => {
  it('muestra errores de campos y confirmación antes de enviar', () => {
    mount(<Registro />);
    submit('REGISTRAR CUENTA');
    expect(screen.getByText(/RUN inválido/)).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La dirección es obligatoria.')).toBeInTheDocument();
    registroValido();
    change(document.getElementById('passConfirm'), 'otra');
    submit('REGISTRAR CUENTA');
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(fetchApi).not.toHaveBeenCalled();
  });

  it('registra en Productos sin enviar un rol y vuelve a login', async () => {
    mount(<Registro />);
    registroValido();
    submit('REGISTRAR CUENTA');
    await waitFor(() => expect(screen.getByTestId('ruta')).toHaveTextContent('/login'));
    const [ruta, peticion] = fetchApi.mock.calls[0];
    expect(ruta).toBe('/api/auth/registro');
    expect(peticion.method).toBe('POST');
    expect(peticion.headers).not.toHaveProperty('Authorization');
    expect(JSON.parse(peticion.body)).toMatchObject({ run: '111111111',
      contrasena: 'lego123', region: regionesYComunas[0].region });
    expect(JSON.parse(peticion.body)).not.toHaveProperty('rol');
    expect(localStorage.getItem('rmstore_usuarios')).toBeNull();
  });

  it.each(['Este correo ya está registrado.', 'Este RUN ya está registrado.'])('muestra conflicto de MySQL %s', async (mensaje) => {
    fetchApi.mockResolvedValueOnce(respuesta(409, { error: mensaje }));
    mount(<Registro />);
    registroValido();
    submit('REGISTRAR CUENTA');
    expect(await screen.findByRole('alert')).toHaveTextContent(mensaje);
    expect(screen.getByTestId('ruta')).toHaveTextContent('/');
  });

  it('restablece la comuna al cambiar de región y limita email, RUN y contraseña', () => {
    mount(<Registro />);
    registroValido();
    change(document.getElementById('regionIdx'), '1');
    expect(document.getElementById('comuna')).toHaveValue('');
    change(document.getElementById('run'), '123456789012');
    change(document.getElementById('email'), 'persona@otro.cl');
    change(document.getElementById('pass'), 'abc');
    submit('REGISTRAR CUENTA');
    expect(screen.getByText(/Correo debe terminar/)).toBeInTheDocument();
    expect(screen.getByText('Contraseña de 4 a 10 caracteres.')).toBeInTheDocument();
  });
});

describe('Administración de usuarios con JWT', () => {
  it('crea un usuario con el rol elegido por el administrador', async () => {
    mount(<UsuarioForm />);
    const datos = [['RUN *','111111111'], ['Rol en el Sistema *','VENDEDOR'],
      ['Nombre *','Nuevo'], ['Apellidos *','Vendedor'], ['Correo Electrónico *','nuevo@gmail.com'],
      ['Región *','0'], ['Comuna *',regionesYComunas[0].comunas[0]], ['Dirección *','Calle 123'], ['Contraseña *','lego123']];
    for (const [name, value] of datos) change(field(name), value);
    submit('GUARDAR USUARIO');
    await waitFor(() => expect(screen.getByTestId('ruta')).toHaveTextContent('/admin/usuarios'));
    const [ruta, peticion] = fetchApi.mock.calls[0];
    expect(ruta).toBe('/api/usuarios');
    expect(peticion.headers.Authorization).toBe('Bearer jwt-admin');
    expect(JSON.parse(peticion.body)).toMatchObject({ nombre: 'Nuevo', rol: 'VENDEDOR', contrasena: 'lego123' });
  });

  it.each(['', 'nueva123'])('envía la edición de un usuario con contraseña opcional', async (clave) => {
    mount(<UsuarioForm />, '/admin/usuario-form?id=2');
    await waitFor(() => expect(field('Nombre *')).toHaveValue('Vendedora'));
    expect(field('RUN *')).toBeDisabled();
    change(field('Nombre *'), 'Editado');
    change(field('Rol en el Sistema *'), 'CLIENTE');
    if (clave) change(field('Nueva Contraseña (opcional)'), clave);
    submit('GUARDAR USUARIO');
    await waitFor(() => expect(screen.getByTestId('ruta')).toHaveTextContent('/admin/usuarios'));
    const [ruta, peticion] = fetchApi.mock.calls[1];
    expect(ruta).toBe('/api/usuarios/2');
    expect(peticion.method).toBe('PUT');
    expect(JSON.parse(peticion.body)).toMatchObject({ run: vendedor.run, nombre: 'Editado', contrasena: clave });
  });

  it('rechaza el formulario incompleto', () => {
    mount(<UsuarioForm />);
    submit('GUARDAR USUARIO');
    expect(window.alert).toHaveBeenCalledWith('Por favor completa los campos obligatorios.');
  });

  it('filtra, confirma eliminación y protege la propia cuenta', async () => {
    mount(<UsuariosLista />);
    const celda = await screen.findByText(vendedor.email);
    const search = screen.getByPlaceholderText('Buscar por RUN, nombre o correo...');
    for (const value of [vendedor.run, vendedor.nombre, vendedor.email]) {
      change(search, value);
      expect(screen.getByText(vendedor.email)).toBeInTheDocument();
      expect(screen.queryByText(admin.email, { selector: 'td' })).not.toBeInTheDocument();
    }
    change(search, '');
    change(screen.getByRole('combobox'), 'VENDEDOR');
    const eliminar = within(celda.closest('tr')).getByRole('button', { name: 'Eliminar' });
    window.confirm.mockReturnValueOnce(false);
    fireEvent.click(eliminar);
    expect(screen.getByText(vendedor.email)).toBeInTheDocument();
    fireEvent.click(eliminar);
    await waitFor(() => expect(screen.queryByText(vendedor.email)).not.toBeInTheDocument());
    expect(fetchApi).toHaveBeenCalledWith('/api/usuarios/2', expect.objectContaining({ method: 'DELETE' }));
    change(screen.getByRole('combobox'), 'ADMIN');
    const filaAdmin = screen.getByText(admin.email, { selector: 'td' }).closest('tr');
    fireEvent.click(within(filaAdmin).getByRole('button', { name: 'Eliminar' }));
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('No puedes eliminar'));
  });
});
