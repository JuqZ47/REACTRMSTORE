import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { autenticar } from '../services/usuarioService';
import { eliminarSesion, guardarSesion, leerSesion, SESION_INVALIDA } from '../services/storageService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [sesion, setSesion] = useState(leerSesion);

  const iniciarSesion = async (email, contrasena) => {
    try {
      const { usuario, token, expiraEn } = await autenticar(email, contrasena);
      const { id, run, nombre, email: correo, rol } = usuario;
      const datosSesion = { id, run, nombre, email: correo, rol, token, expiraEn };
      guardarSesion(datosSesion);
      setSesion(datosSesion);
      return { exito: true, rol, nombre };
    } catch (error) {
      return { exito: false, mensaje: error.message };
    }
  };

  const cerrarSesion = useCallback(() => {
    eliminarSesion();
    setSesion(null);
  }, []);

  useEffect(() => {
    if (!sesion) return;
    const tiempoRestante = Date.parse(sesion.expiraEn) - Date.now();
    const expiracion = setTimeout(cerrarSesion, tiempoRestante);
    window.addEventListener(SESION_INVALIDA, cerrarSesion);
    return () => {
      clearTimeout(expiracion);
      window.removeEventListener(SESION_INVALIDA, cerrarSesion);
    };
  }, [sesion, cerrarSesion]);

  return (
    <AuthContext.Provider value={{ sesion, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
