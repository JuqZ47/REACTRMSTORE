import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { obtenerCategorias } from '../services/catalogoService';
import {
  obtenerProductos, crearProducto, actualizarProducto,
  eliminarProducto, descontarStockProductos,
} from '../services/productoService';

const ProductosContext = createContext(null);

export function ProductosProvider({ children }) {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [categoriasRemotas, setCategoriasRemotas] = useState([]);
  const [errorCatalogos, setErrorCatalogos] = useState('');

  useEffect(() => {
    let activo = true;
    obtenerCategorias().then(lista => {
      if (activo) setCategoriasRemotas(lista.map(categoria => categoria.nombre));
    }).catch(e => { if (activo) setErrorCatalogos(e.message); });
    return () => { activo = false; };
  }, []);

  // Las categorías ya utilizadas por Productos siguen visibles aunque Catálogos esté caído.
  const categorias = [...new Set([...categoriasRemotas, ...productos.map(p => p.categoria)])].filter(Boolean);

  const recargar = useCallback(async () => {
    try {
      const lista = await obtenerProductos();
      setProductos(lista);
      setError('');
      return lista;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    recargar().catch(() => {}); // El error aparece en el aviso de conexión.
  }, [recargar]);

  const guardarProducto = async (producto, editId) => {
    const resultado = editId
      ? await actualizarProducto(editId, producto)
      : await crearProducto(producto);
    setProductos(prev => {
      const existe = prev.some(p => p.id === resultado.id);
      return existe ? prev.map(p => p.id === resultado.id ? resultado : p) : [...prev, resultado];
    });
    await recargar().catch(() => {});
    return resultado;
  };

  const borrarProducto = async (id) => {
    await eliminarProducto(id);
    setProductos(prev => prev.filter(p => p.id !== id));
    await recargar().catch(() => {});
  };

  const descontarStock = async (items) => {
    const resultado = await descontarStockProductos(items);
    const stockActual = new Map(resultado.map(p => [p.id, p.stock]));
    setProductos(prev => prev.map(p => stockActual.has(p.id) ? { ...p, stock: stockActual.get(p.id) } : p));
    await recargar().catch(() => {});
    return resultado;
  };

  return (
    <ProductosContext.Provider value={{
      productos, categorias, cargando, error, errorCatalogos, recargar,
      guardarProducto, borrarProducto, descontarStock,
    }}>
      {error && (
        <div className="alert alert-danger rounded-0 text-center mb-0" role="alert">
          <strong>Catálogo sin conexión:</strong> {error}{' '}
          <button className="btn btn-sm btn-outline-danger ms-2" onClick={() => recargar().catch(() => {})}>
            Reintentar
          </button>
        </div>
      )}
      {errorCatalogos && <div className="alert alert-warning rounded-0 text-center mb-0" role="status">{errorCatalogos} Se muestran las categorías del inventario disponible.</div>}
      {children}
    </ProductosContext.Provider>
  );
}

export function useProductos() {
  const context = useContext(ProductosContext);
  if (!context) throw new Error('useProductos requiere ProductosProvider');
  return context;
}
