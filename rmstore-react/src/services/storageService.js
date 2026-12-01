const CLAVE_SESION = 'rmstore_sesion_activa';

export const SESION_INVALIDA = 'rmstore:sesion-invalida';

export function leerSesion() {
  try {
    const datos = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
    return datos?.token && Date.parse(datos.expiraEn) > Date.now() ? datos : null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion) {
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

export function eliminarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}
