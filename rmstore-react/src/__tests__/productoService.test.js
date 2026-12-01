import { afterEach, describe, expect, it, vi } from 'vitest';
import { obtenerProductos, crearProducto, eliminarProducto, descontarStockProductos } from '../services/productoService';
import { guardarSesion, SESION_INVALIDA } from '../services/storageService';

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('Cliente HTTP del microservicio', () => {
  it('consulta catálogo desde la API, nunca desde localStorage', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => [{ id: 'LEG-001' }] });
    vi.stubGlobal('fetch', f);
    expect(await obtenerProductos()).toEqual([{ id: 'LEG-001' }]);
    expect(f).toHaveBeenCalledWith('/api/productos', expect.anything());
  });
  it('envía JWT y JSON para crear productos', async () => {
    guardarSesion({ token: 'token-de-prueba', expiraEn: new Date(Date.now() + 60_000).toISOString() });
    const f = vi.fn().mockResolvedValue({ ok: true, status: 201, json: async () => ({ id: 'LEG-007' }) });
    vi.stubGlobal('fetch', f);
    await crearProducto({ id: 'LEG-007' });
    expect(f.mock.calls[0][1].method).toBe('POST');
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer token-de-prueba');
    expect(JSON.parse(f.mock.calls[0][1].body).id).toBe('LEG-007');
  });
  it('informa que la sesión dejó de ser válida si Productos devuelve 401', async () => {
    guardarSesion({ token: 'token-de-prueba', expiraEn: new Date(Date.now() + 60_000).toISOString() });
    const aviso = vi.fn();
    window.addEventListener(SESION_INVALIDA, aviso, { once: true });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    await expect(eliminarProducto('LEG-007')).rejects.toThrow('Vuelve a iniciar sesión');
    expect(aviso).toHaveBeenCalledOnce();
  });
  it('gestiona DELETE HTTP 204 sin intentar JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 204 }));
    expect(await eliminarProducto('LEG-007')).toBeNull();
  });
  it('manda stock al servidor y muestra errores de negocio', async () => {
    guardarSesion({ token: 'jwt-cliente', expiraEn: new Date(Date.now() + 60_000).toISOString() });
    const f = vi.fn().mockResolvedValue({ ok: false, status: 409, json: async () => ({ error: 'Stock insuficiente' }) });
    vi.stubGlobal('fetch', f);
    await expect(descontarStockProductos([
      { id: 'LEG-001', cant: 99 }, { id: 'LEG-002', cantidad: 1 },
    ])).rejects.toThrow('Stock insuficiente');
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer jwt-cliente');
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({
      items: [{ id: 'LEG-001', cantidad: 99 }, { id: 'LEG-002', cantidad: 1 }],
    });
  });
  it('explica la respuesta de acceso denegado aunque no traiga un cuerpo JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 403, json: async () => { throw new SyntaxError('Cuerpo vacío'); },
    }));
    await expect(crearProducto({ id: 'LEG-007' })).rejects.toThrow('Error HTTP 403');
  });
});
