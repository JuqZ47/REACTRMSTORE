import React from 'react';
import { fireEvent, render, screen, within, cleanup } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Registro from '../pages/public/Registro';
import UsuarioForm from '../pages/admin/UsuarioForm';
import UsuariosLista from '../pages/admin/UsuariosLista';
import { regionesYComunas, usuariosIniciales } from '../data/mockData';
const m = vi.hoisted(() => ({ sesion: { rol: 'ADMIN', email: 'admin@duoc.cl', run: '11111111K' }, cerrarSesion: vi.fn() }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => m }));
function Ruta() { return <output data-testid="ruta">{useLocation().pathname}</output>; }
const mount = (ui, path = '/') => render(<MemoryRouter initialEntries={[path]}><Ruta />{ui}</MemoryRouter>);
const change = (input, value) => fireEvent.change(input, { target: { value } });
const field = (label) => screen.getByText(label, { selector: 'label' }).parentElement.querySelector('input,select');
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks();
  localStorage.setItem('rmstore_usuarios', JSON.stringify(usuariosIniciales));
  vi.spyOn(window, 'alert').mockImplementation(() => {});
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(() => cleanup());
function registroValido() {
  for (const [id, value] of Object.entries({ run: '111111111', nombre: 'Cliente', apellidos: 'RMSTORE', email: 'registro@gmail.com', pass: 'lego123', passConfirm: 'lego123', regionIdx: '0', comuna: regionesYComunas[0].comunas[0], direccion: 'Calle 123' })) change(document.getElementById(id), value);
}
describe('Registro controlado y validación local', () => {
  it('muestra errores de todos los campos y contraseña no coincidente', () => {
    mount(<Registro />); fireEvent.submit(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }).closest('form'));
    expect(screen.getByText(/RUN inválido/)).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La dirección es obligatoria.')).toBeInTheDocument();
    registroValido(); change(document.getElementById('passConfirm'), 'otra');
    fireEvent.submit(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }).closest('form'));
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
  });
  it('crea un CLIENTE con RUN válido, región y contraseña codificada y vuelve a login', () => {
    mount(<Registro />); registroValido();
    fireEvent.submit(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }).closest('form'));
    const users = JSON.parse(localStorage.getItem('rmstore_usuarios'));
    expect(users.find(u => u.email === 'registro@gmail.com')).toMatchObject({ run: '111111111', rol: 'CLIENTE', pass: btoa('lego123'), region: regionesYComunas[0].region });
    expect(screen.getByTestId('ruta')).toHaveTextContent('/login');
  });
  it('rechaza correo duplicado y RUN duplicado sin guardar', () => {
    mount(<Registro />); registroValido(); change(document.getElementById('email'), usuariosIniciales[0].email);
    fireEvent.submit(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }).closest('form'));
    expect(screen.getByText('Este correo ya está registrado.')).toBeInTheDocument();
    localStorage.setItem('rmstore_usuarios', JSON.stringify([{ ...usuariosIniciales[0], run: '111111111' }]));
    change(document.getElementById('email'), 'registro@gmail.com');
    fireEvent.submit(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }).closest('form'));
    expect(screen.getByText('Este RUN ya está registrado.')).toBeInTheDocument();
  });
  it('cambiar región restablece la comuna; limita email, RUN y contraseña', () => {
    mount(<Registro />); registroValido();
    change(document.getElementById('regionIdx'), '1'); expect(document.getElementById('comuna')).toHaveValue('');
    change(document.getElementById('run'), '123456789012'); change(document.getElementById('email'), 'persona@otro.cl'); change(document.getElementById('pass'), 'abc');
    fireEvent.submit(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }).closest('form'));
    expect(screen.getByText(/Correo debe terminar/)).toBeInTheDocument();
    expect(screen.getByText('Contraseña de 4 a 10 caracteres.')).toBeInTheDocument();
  });
});
describe('Administración local de usuarios', () => {
  it('crea un usuario con formulario controlado', () => {
    mount(<UsuarioForm />);
    for (const [name,value] of [['RUN *','111111111'], ['Rol en el Sistema *','VENDEDOR'], ['Nombre *','Nuevo'], ['Apellidos *','Vendedor'], ['Correo Electrónico *','nuevo@gmail.com'], ['Región *','0'], ['Comuna *',regionesYComunas[0].comunas[0]], ['Dirección *','Calle 123'], ['Contraseña *','lego123']]) change(field(name),value);
    fireEvent.submit(screen.getByRole('button', { name: 'GUARDAR USUARIO' }).closest('form'));
    expect(JSON.parse(localStorage.getItem('rmstore_usuarios')).find(u=>u.run==='111111111')).toMatchObject({ nombre:'Nuevo',rol:'VENDEDOR',pass:btoa('lego123') });
    expect(screen.getByTestId('ruta')).toHaveTextContent('/admin/usuarios');
  });
  it.each([false,true])('edita datos sin cambiar RUN y cambio de contraseña %s', (cambiaPass) => {
    const user=usuariosIniciales[1]; mount(<UsuarioForm />, `/admin/usuario-form?run=${user.run}`);
    expect(field('RUN *')).toBeDisabled(); change(field('Nombre *'),'Editado'); change(field('Rol en el Sistema *'),'CLIENTE');
    if(cambiaPass) change(field('Nueva Contraseña (opcional)'),'nueva123');
    fireEvent.submit(screen.getByRole('button', { name: 'GUARDAR USUARIO' }).closest('form'));
    const guardado=JSON.parse(localStorage.getItem('rmstore_usuarios')).find(u=>u.run===user.run);
    expect(guardado.nombre).toBe('Editado'); expect(guardado.pass).toBe(cambiaPass?btoa('nueva123'):user.pass);
  });
  it('rechaza formulario incompleto en administración', () => {
    mount(<UsuarioForm />); fireEvent.submit(screen.getByRole('button', { name: 'GUARDAR USUARIO' }).closest('form'));
    expect(window.alert).toHaveBeenCalledWith('Por favor completa los campos obligatorios.');
  });
  it('filtra por RUN, nombre, correo y rol, confirma eliminación y protege la propia cuenta', () => {
    mount(<UsuariosLista />);
    const search=screen.getByPlaceholderText('Buscar por RUN, nombre o correo...');
    for(const value of [usuariosIniciales[1].run,usuariosIniciales[1].nombre,usuariosIniciales[1].email]) {
      change(search,value);expect(screen.getByText(usuariosIniciales[1].email)).toBeInTheDocument();
      expect(screen.queryByText(usuariosIniciales[0].email,{selector:'td'})).not.toBeInTheDocument();
    }
    change(search,'');change(screen.getByRole('combobox'),'VENDEDOR');
    const row=screen.getByText(usuariosIniciales[1].email).closest('tr');
    window.confirm.mockReturnValueOnce(false);fireEvent.click(within(row).getByRole('button',{name:'Eliminar'}));
    expect(screen.getByText(usuariosIniciales[1].email)).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('button',{name:'Eliminar'}));
    expect(screen.queryByText(usuariosIniciales[1].email)).not.toBeInTheDocument();
    change(screen.getByRole('combobox'),'ADMIN');
    fireEvent.click(within(screen.getByText(usuariosIniciales[0].email,{selector:'td'}).closest('tr')).getByRole('button',{name:'Eliminar'}));
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('No puedes eliminar'));
  });
});
