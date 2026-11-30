import { describe, it, expect, beforeEach } from 'vitest';
import { getUsuariosStorage, saveUsuarioStorage, deleteUsuarioStorage } from '../services/storageService';

describe('Persistencia académica de usuarios', () => {
  beforeEach(() => localStorage.clear());
  it('inicializa usuarios y permite guardar y eliminar', () => {
    const originales = getUsuariosStorage();
    expect(originales.length).toBeGreaterThan(0);
    const usuario = { ...originales[0], run: '99999999K', email: 'demo@gmail.com' };
    saveUsuarioStorage(usuario);
    expect(getUsuariosStorage().some(u => u.run === '99999999K')).toBe(true);
    deleteUsuarioStorage('99999999K');
    expect(getUsuariosStorage().some(u => u.run === '99999999K')).toBe(false);
  });
});
