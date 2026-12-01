import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import AdminSidebar from '../../components/admin/AdminSidebar';
import { regionesYComunas } from '../../data/mockData';
import { actualizarUsuario, crearUsuario, obtenerUsuario } from '../../services/usuarioService';
import { useAuth } from '../../context/AuthContext';

const UsuarioForm = () => {
  const { sesion, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('id');
  const editaCuentaPropia = editId !== null && editId === String(sesion?.id);
  const [usuarioCargado, setUsuarioCargado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    run: '',
    rol: '',
    nombre: '',
    apellidos: '',
    email: '',
    regionIdx: '',
    comuna: '',
    direccion: '',
    pass: '',
  });

  useEffect(() => {
    if (!editId) return;
    let activo = true;
    obtenerUsuario(editId).then((usuario) => {
      if (!activo) return;
      const region = regionesYComunas.findIndex((reg) => reg.region === usuario.region);
      setFormData({
        run: usuario.run || '',
        rol: usuario.rol,
        nombre: usuario.nombre,
        apellidos: usuario.apellidos,
        email: usuario.email,
        regionIdx: region !== -1 ? region : '',
        comuna: usuario.comuna,
        direccion: usuario.direccion,
        pass: '',
      });
      setUsuarioCargado(editId);
      setError('');
    }).catch((e) => { if (activo) setError(e.message); });
    return () => { activo = false; };
  }, [editId]);

  const puedeGuardar = !enviando && (!editId || usuarioCargado === editId);
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!puedeGuardar) return;
    if (!formData.nombre || !formData.apellidos || !formData.email || !formData.rol) {
      alert('Por favor completa los campos obligatorios.');
      return;
    }

    const datos = {
      run: formData.run.trim().toUpperCase(),
      nombre: formData.nombre.trim(),
      apellidos: formData.apellidos.trim(),
      email: formData.email.trim().toLowerCase(),
      rol: formData.rol,
      region: formData.regionIdx === '' ? '' : regionesYComunas[Number(formData.regionIdx)].region,
      comuna: formData.comuna,
      direccion: formData.direccion.trim(),
      contrasena: formData.pass.trim(),
    };
    setError('');
    setEnviando(true);
    try {
      if (editId) {
        await actualizarUsuario(editId, datos);
        alert('¡Usuario actualizado exitosamente!');
      } else {
        await crearUsuario(datos);
        alert('¡Usuario registrado exitosamente!');
      }
      if (editaCuentaPropia) cerrarSesion();
      navigate(editaCuentaPropia ? '/login' : '/admin/usuarios');
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  };

  const userEmail = sesion?.usuario?.correo || sesion?.email || 'admin@duoc.cl';

  return (
    <div className="container-fluid p-2 p-md-3 bg-light min-vh-100">
      <div className="row g-3 m-0">
        {/* COLUMNA 1: Sidebar adaptable */}
        <div className="col-12 col-lg-3 col-xl-2 p-0 pe-lg-2">
          <AdminSidebar activo="usuarios" />
        </div>

        {/* COLUMNA 2: Formulario de Usuario */}
        <div className="col-12 col-lg-9 col-xl-10 p-0 ps-lg-2">
          {/* Encabezado Responsivo */}
          <header className="card border-0 shadow-sm rounded-4 p-3 mb-3 bg-white">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
              <h2 className="h5 h4-md fw-bold mb-0 text-dark">
                <i className="bi bi-person-plus text-danger me-2"></i>
                {editId ? 'Editar Usuario' : 'Nuevo Usuario'}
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
                  <label className="form-label fw-semibold">RUN *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.run}
                    onChange={(e) => setFormData({ ...formData, run: e.target.value })}
                    disabled={!!editId}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Rol en el Sistema *</label>
                  <select
                    className="form-select"
                    value={formData.rol}
                    onChange={(e) => setFormData({ ...formData, rol: e.target.value })}
                    disabled={editaCuentaPropia}
                    required
                  >
                    <option value="">-- Seleccionar Rol --</option>
                    <option value="ADMIN">Administrador</option>
                    <option value="VENDEDOR">Vendedor</option>
                    <option value="CLIENTE">Cliente</option>
                  </select>
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Nombre *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Apellidos *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.apellidos}
                    onChange={(e) => setFormData({ ...formData, apellidos: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Correo Electrónico *</label>
                <input
                  type="email"
                  className="form-control"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Región *</label>
                  <select
                    className="form-select"
                    value={formData.regionIdx}
                    onChange={(e) =>
                      setFormData({ ...formData, regionIdx: e.target.value, comuna: '' })
                    }
                  >
                    <option value="">-- Selecciona región --</option>
                    {regionesYComunas.map((item, idx) => (
                      <option key={idx} value={idx}>
                        {item.region}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">Comuna *</label>
                  <select
                    className="form-select"
                    value={formData.comuna}
                    onChange={(e) => setFormData({ ...formData, comuna: e.target.value })}
                    disabled={formData.regionIdx === ''}
                  >
                    <option value="">-- Selecciona comuna --</option>
                    {formData.regionIdx !== '' &&
                      regionesYComunas[Number(formData.regionIdx)].comunas.map((c, i) => (
                        <option key={i} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Dirección *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                />
              </div>

              <div className="row g-3 mb-4">
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold">
                    {editId ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    value={formData.pass}
                    onChange={(e) => setFormData({ ...formData, pass: e.target.value })}
                    required={!editId}
                    maxLength={72}
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {error && <div className="alert alert-danger" role="alert">{error}</div>}
              <div className="d-flex flex-column flex-sm-row gap-2 pt-2">
                <button type="submit" className="btn btn-danger fw-bold flex-grow-1 py-2" disabled={!puedeGuardar}>
                  GUARDAR USUARIO
                </button>
                <Link to="/admin/usuarios" className="btn btn-outline-secondary fw-semibold py-2">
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

export default UsuarioForm;
