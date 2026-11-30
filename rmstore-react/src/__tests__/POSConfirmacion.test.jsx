import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import VendedorPOS from '../pages/admin/VendedorPOS';
import { setsIniciales } from '../data/mockData';
const m=vi.hoisted(()=>({ sesion:{ email:'vendedor@duoc.cl',rol:'VENDEDOR' },productos:[],descontarStock:vi.fn(),recargar:vi.fn(),cerrarSesion:vi.fn() }));
vi.mock('../context/ProductosContext',()=>({useProductos:()=>m}));
vi.mock('../context/AuthContext',()=>({useAuth:()=>m}));
const mount=()=>render(<MemoryRouter><VendedorPOS/></MemoryRouter>);
const agregar=(i=0)=>fireEvent.click(screen.getByText(setsIniciales[i].nombre,{selector:'.pos-product-card h6'}));
const metodo=value=>fireEvent.change(screen.getByRole('combobox',{name:''}),{target:{value}});
const confirmar=()=>fireEvent.click(screen.getByRole('button',{name:'COMPLETAR VENTA'}));
beforeEach(()=>{
 localStorage.clear();vi.resetAllMocks();m.productos=structuredClone(setsIniciales);
 localStorage.setItem('rmstore_turno_caja',JSON.stringify({estado:'ABIERTA',vendedor:m.sesion.email}));
 m.descontarStock.mockResolvedValue([]);m.recargar.mockResolvedValue([]);
 vi.spyOn(window,'alert').mockImplementation(()=>{});
});
afterEach(()=>vi.restoreAllMocks());
describe('POS con confirmación de inventario',()=>{
 it('rechaza ticket vacío y efectivo insuficiente sin enviar stock',()=>{
  mount();confirmar();expect(window.alert).toHaveBeenLastCalledWith('Selecciona al menos un producto.');
  agregar();confirmar();expect(window.alert).toHaveBeenLastCalledWith('El monto ingresado en efectivo es menor al total a pagar.');
  expect(m.descontarStock).not.toHaveBeenCalled();expect(localStorage.getItem('rmstore_ventas')).toBeNull();
 });
 it('espera el servidor, impide doble clic y registra una venta con vuelto exacto',async()=>{
  let resolver;m.descontarStock.mockImplementation(()=>new Promise(resolve=>{resolver=resolve}));
  mount();agregar();fireEvent.change(screen.getByPlaceholderText('$0'),{target:{value:'200000'}});
  fireEvent.change(screen.getByPlaceholderText('RUN / Nombre (Opcional)'),{target:{value:'Cliente RMSTORE'}});
  confirmar();confirmar();expect(screen.getByRole('button',{name:'COMPLETAR VENTA'})).toBeDisabled();
  expect(m.descontarStock).toHaveBeenCalledTimes(1);expect(localStorage.getItem('rmstore_ventas')).toBeNull();
  await act(async()=>resolver([]));
  const ventas=JSON.parse(localStorage.getItem('rmstore_ventas'));
  expect(ventas).toHaveLength(1);expect(ventas[0]).toMatchObject({total:169990,pagoCon:200000,vuelto:30010,cliente:'Cliente RMSTORE',metodoPago:'Efectivo'});
  expect(ventas[0].items[0]).toMatchObject({id:'LEG-001',cant:1});
  expect(JSON.parse(localStorage.getItem('rmstore_ultimo_ticket'))).toEqual(ventas[0]);
 });
 it.each(['Debito','Transferencia'])('confirma pago %s sin exigir efectivo y permite imprimir',async(value)=>{
  const doc={open:vi.fn(),write:vi.fn(),close:vi.fn()};vi.spyOn(window,'open').mockReturnValue({document:doc});
  mount();agregar();fireEvent.change(screen.getAllByRole('combobox')[1],{target:{value}});confirmar();
  await waitFor(()=>expect(localStorage.getItem('rmstore_ventas')).not.toBeNull());
  expect(JSON.parse(localStorage.getItem('rmstore_ventas'))[0]).toMatchObject({metodoPago:value,pagoCon:169990,vuelto:0});
  fireEvent.click(screen.getByRole('button',{name:'Imprimir',exact:true}));
  expect(doc.write).toHaveBeenCalledWith(expect.stringContaining(setsIniciales[0].nombre));
  expect(doc.write).toHaveBeenCalledWith(expect.stringContaining('169.990'));
  expect(doc.close).toHaveBeenCalledTimes(1);
 });
 it('un conflicto conserva ticket y no guarda venta ni último comprobante',async()=>{
  m.descontarStock.mockRejectedValue(new Error('Stock insuficiente'));
  mount();agregar();fireEvent.change(screen.getAllByRole('combobox')[1],{target:{value:'Debito'}});confirmar();
  await waitFor(()=>expect(window.alert).toHaveBeenCalledWith('Stock insuficiente'));
  expect(m.recargar).toHaveBeenCalledTimes(1);expect(localStorage.getItem('rmstore_ventas')).toBeNull();
  expect(localStorage.getItem('rmstore_ultimo_ticket')).toBeNull();
  expect(screen.getByRole('button',{name:'COMPLETAR VENTA'})).toBeEnabled();
 });
 it('controla cantidad, máximo stock, filtros y limpiar ticket sin descontar',()=>{
  m.productos[0].stock=2;mount();agregar();agregar();agregar();
  expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Stock máximo alcanzado'));
  fireEvent.click(screen.getByRole('button',{name:'+'}));
  expect(window.alert).toHaveBeenCalledWith('Límite de stock: 2 disponibles.');
  fireEvent.click(screen.getByRole('button',{name:'-'}));fireEvent.click(screen.getByRole('button',{name:'-'}));
  fireEvent.change(screen.getByPlaceholderText('Buscar por código, barra o nombre...'),{target:{value:'LEG-002'}});
  expect(screen.getByText(setsIniciales[1].nombre,{selector:'.pos-product-card h6'})).toBeInTheDocument();
  expect(screen.queryByText(setsIniciales[0].nombre,{selector:'.pos-product-card h6'})).not.toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('Buscar por código, barra o nombre...'),{target:{value:''}});
  fireEvent.change(screen.getAllByRole('combobox')[0],{target:{value:'Technic'}});agregar(1);
  fireEvent.click(screen.getByRole('button',{name:/Limpiar/i}));
  expect(m.descontarStock).not.toHaveBeenCalled();
 });
 it('abre caja cuando no hay turno y permite reimpresión solo con ticket',()=>{
  localStorage.removeItem('rmstore_turno_caja');mount();
  fireEvent.change(screen.getByPlaceholderText('Ej: 50000'),{target:{value:'70000'}});
  fireEvent.click(screen.getByRole('button',{name:/ABRIR CAJA/i}));
  expect(JSON.parse(localStorage.getItem('rmstore_turno_caja'))).toMatchObject({estado:'ABIERTA',montoInicial:70000});
  fireEvent.click(screen.getByRole('button',{name:'Reimprimir'}));
  expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('No hay ningún ticket'));
  fireEvent.click(screen.getByRole('button',{name:'Cierre'}));
  expect(screen.getByPlaceholderText('Monto contado...')).toBeInTheDocument();
 });
});
