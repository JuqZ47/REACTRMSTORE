import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { useProductos } from '../../context/ProductosContext';
import { useAuth } from '../../context/AuthContext';

const ProductoForm = () => {
  const { sesion } = useAuth();
  const { productos, categorias: categoriasCatalogo = [], guardarProducto } = useProductos();
  const [guardando, setGuardando] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('id');

  const [formData, setFormData] = useState({
    id: '',
    nombre: '',
    categoria: '',
    precio: '',
    stock: '',
    stockCritico: 3,
    descripcion: '',
    imagen: ''
  });

  useEffect(() => {
    if (editId) {
      const p = productos.find((item) => (item.id || item.codigo) === editId);
      if (p) {
        setFormData({
          id: p.id || p.codigo,
          nombre: p.nombre || '',
          categoria: p.categoria || '',
          precio: p.precio ?? '',
          stock: p.stock ?? '',
          stockCritico: p.stockCritico ?? 3,
          descripcion: p.descripcion || '',
          imagen: (p.imagenes && p.imagenes[0]) || p.imagen || ''
        });
      }
    }
  }, [editId, productos]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !formData.id ||
      !formData.nombre ||
      !formData.categoria ||
      formData.precio === '' ||
      formData.stock === ''
    ) {
      alert('Por favor completa todos los campos requeridos.');
      return;
    }

    const original = editId ? productos.find(p => p.id === editId) : null;
    const imagen = formData.imagen.trim() || '/img/lego-default.png';
    const galeria = original?.imagenes?.length && original.imagenes[0] === imagen
      ? original.imagenes : [imagen];

    const productoGuardar = {
      id: formData.id.trim().toUpperCase(),
      codigo: formData.id.trim().toUpperCase(),
      nombre: formData.nombre.trim(),
      categoria: formData.categoria,
      precio: Number(formData.precio),
      stock: Number(formData.stock),
      stockCritico: Number(formData.stockCritico),
      descripcion: formData.descripcion.trim(),
      imagen: original?.imagenes?.[0] === imagen ? (original.imagen || imagen) : imagen,
      imagenes: galeria
    };

    setGuardando(true);
    try {
      await guardarProducto(productoGuardar, editId);
      alert(editId ? '¡Producto actualizado en MySQL!' : '¡Producto creado en MySQL!');
      navigate('/admin/productos');
    } catch (error) {
      alert(error.message);
    } finally {
      setGuardando(false);
    }
  };

  const userEmail = sesion?.usuario?.correo || sesion?.email || 'admin@duoc.cl';

  return (
    <div className="container-fluid p-2 p-md-3 bg-light min-vh-100">
      <div className="row g-3 m-0">
        {/* COLUMNA 1: Sidebar adaptable */}
        <div className="col-12 col-lg-3 col-xl-2 p-0 pe-lg-2">
          <AdminSidebar activo="productos" />
        </div>

        {/* COLUMNA 2: Formulario de Producto */}
        <div className="col-12 col-lg-9 col-xl-10 p-0 ps-lg-2">
          {/* Encabezado Responsivo */}
          <header className="card border-0 shadow-sm rounded-4 p-3 mb-3 bg-white">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
              <h2 className="h5 h4-md fw-bold mb-0 text-dark">
                <i className="bi bi-box-seam text-danger me-2"></i>
                {editId ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <div className="d-flex align-items-center gap-2 ms-auto ms-sm-0">
                <span className="badge bg-light text-dark border px-3 py-2 fw-semibold fs-6 shadow-sm">
                  <i className="bi bi-person-circle me-2 text-danger"></i>
                  {userEmail}
                </span>
              </div>
            </div>
          </header>

          {/* Tarjeta del Formulario */}
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 bg-white">
            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Código ID *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.id}
                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                    disabled={!!editId}
                    placeholder="Ej: LEG-007"
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Categoría *</label>
                  <select
                    className="form-select"
                    value={formData.categoria}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                    required
                  >
                    <option value="">-- Seleccionar --</option>
                    {[...new Set(['Star Wars', 'Technic', 'Harry Potter', 'City', 'Icons', 'Marvel', ...categoriasCatalogo])].map(categoria => <option key={categoria} value={categoria}>{categoria}</option>)}
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Nombre del Set *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej: Lego Technic Bugatti"
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Precio ($ CLP) *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.precio}
                    onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                    placeholder="99990"
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Stock Inicial *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="10"
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Umbral de stock crítico *</label>
                <input type="number" min="0" className="form-control"
                  value={formData.stockCritico}
                  onChange={(e) => setFormData({ ...formData, stockCritico: e.target.value })}
                  required />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">URL Imagen</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.imagen}
                  onChange={(e) => setFormData({ ...formData, imagen: e.target.value })}
                  placeholder="https://..."
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-semibold">Descripción</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                ></textarea>
              </div>

              <div className="d-flex flex-column flex-sm-row gap-2 pt-2">
                <button type="submit" disabled={guardando} className="btn btn-danger fw-bold flex-grow-1 py-2">
                  GUARDAR PRODUCTO
                </button>
                <Link to="/admin/productos" className="btn btn-outline-secondary fw-semibold py-2">
                  Volver
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductoForm;