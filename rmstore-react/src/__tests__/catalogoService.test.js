import { afterEach, expect, it, vi } from 'vitest';
import { obtenerCategorias } from '../services/catalogoService';
afterEach(()=>vi.unstubAllGlobals());
it('consume las categorías reales del contrato de Julián',async()=>{
 const datos=[{id:1,nombre:'Star Wars'},{id:2,nombre:'Technic'}];
 const fetch=vi.fn().mockResolvedValue({ok:true,json:async()=>datos});vi.stubGlobal('fetch',fetch);
 expect(await obtenerCategorias()).toEqual(datos);expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/v1/categorias');
});
it('propaga fallo de conexión y respuestas HTTP inválidas',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new TypeError('network')));
 await expect(obtenerCategorias()).rejects.toThrow('No se pudo conectar');
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false,status:503}));
 await expect(obtenerCategorias()).rejects.toThrow('HTTP 503');
});
it('rechaza un formato ajeno al contrato sin inventar categorías',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({error:'no es lista'})}));
 await expect(obtenerCategorias()).rejects.toThrow('formato inválido');
});
