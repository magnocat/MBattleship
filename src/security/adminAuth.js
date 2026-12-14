import { computeSha256 } from '../storage/hwid.js';

const ADMIN_SESSION_KEY = 'mbattleship_admin_session';

/**
 * Obtém o hash SHA-256 esperado para o modo ADMIN a partir do ambiente de build.
 * @returns {string}
 */
function getExpectedAdminHash() {
  try {
    const envHash = import.meta?.env?.VITE_ADMIN_PASS_HASH;
    if (typeof envHash === 'string' && /^[a-f0-9]{64}$/i.test(envHash)) {
      return envHash.toLowerCase();
    }
  } catch {
    // Ambiente sem import.meta.env
  }
  return '';
}

/**
 * Verifica a senha de administrador comparando seu SHA-256 com VITE_ADMIN_PASS_HASH.
 * @param {string} password
 * @returns {Promise<boolean>}
 */
export async function verifyAdminPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return false;
  }
  const expected = getExpectedAdminHash();
  if (!expected) {
    return false;
  }
  const actual = await computeSha256(password);
  const ok = actual === expected;
  if (ok) {
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    } catch {
      // Ignora erro de armazenamento em modo restrito
    }
  }
  return ok;
}

/**
 * Informa se a sessão atual está autenticada como administrador.
 * @returns {boolean}
 */
export function isAdminAuthenticated() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Encerra a sessão administrativa atual.
 */
export function logoutAdmin() {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignora erro de armazenamento
  }
}
