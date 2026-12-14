import { parseSafeTxtPayload, sanitizeText } from '../security/sanitizer.js';

const SAVE_PREFIX = 'mbattleship_save_';
const PROFILE_PREFIX = 'mbattleship_profile_';

/**
 * Formata um objeto de estado em texto puro (.txt) legível por humanos e máquinas.
 * @param {string} type
 * @param {string} hwidHash
 * @param {object} payload
 * @returns {string}
 */
export function formatTxtRecord(type, hwidHash, payload) {
  const safeType = sanitizeText(type, 24) || 'MATCH';
  const safeHwid = sanitizeText(hwidHash, 64);
  const lines = [
    '# MBATTLESHIP 3D - REGISTRO EM TEXTO PURO (ASD-STE100)',
    `TIPO=${safeType}`,
    `HWID_HASH=${safeHwid}`,
    `ATUALIZADO_EM=${new Date().toISOString()}`,
    `PAYLOAD_JSON=${JSON.stringify(payload)}`,
  ];
  return lines.join('\n') + '\n';
}

export function saveMatchTxt(hwidHash, matchSnapshot) {
  const txt = formatTxtRecord('MATCH', hwidHash, matchSnapshot);
  try {
    localStorage.setItem(`${SAVE_PREFIX}${hwidHash}`, txt);
  } catch {
    // Ignora falha de cota
  }
  return txt;
}

export function loadMatchTxt(hwidHash) {
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${hwidHash}`);
    if (!raw) return null;
    return parseSafeTxtPayload(raw);
  } catch {
    return null;
  }
}

export function saveProfileTxt(hwidHash, profile) {
  const txt = formatTxtRecord('PROFILE', hwidHash, profile);
  try {
    localStorage.setItem(`${PROFILE_PREFIX}${hwidHash}`, txt);
  } catch {
    // Ignora falha de cota
  }
  return txt;
}

export function loadProfileTxt(hwidHash) {
  try {
    const raw = localStorage.getItem(`${PROFILE_PREFIX}${hwidHash}`);
    if (!raw) return null;
    return parseSafeTxtPayload(raw);
  } catch {
    return null;
  }
}

export function downloadTxtFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
