/**
 * Módulo de sanitização e validação de entradas.
 * Padrão ASD-STE100: frases curtas, voz ativa, termos consistentes.
 */

const VALID_COORD_RE = /^[A-J](?:10|[1-9])$/;
const VALID_ORIENTATION_RE = /^[HV]$/;
const VALID_HASH_RE = /^[a-f0-9]{16,64}$/i;

/**
 * Remove caracteres perigosos para evitar XSS em textos exibidos na tela.
 * @param {unknown} value
 * @param {number} maxLength
 * @returns {string}
 */
export function sanitizeText(value, maxLength = 120) {
  if (typeof value !== 'string') {
    return '';
  }
  return Array.from(value.replace(/[<>`"'&\\]/g, ''))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim()
    .slice(0, maxLength);
}

/**
 * Valida uma coordenada do tabuleiro 10x10 (A1 até J10).
 * @param {unknown} coord
 * @returns {boolean}
 */
export function isValidCoord(coord) {
  return typeof coord === 'string' && VALID_COORD_RE.test(coord.toUpperCase());
}

/**
 * Valida a orientação do navio (H ou V).
 * @param {unknown} orientation
 * @returns {boolean}
 */
export function isValidOrientation(orientation) {
  return typeof orientation === 'string' && VALID_ORIENTATION_RE.test(orientation.toUpperCase());
}

/**
 * Valida um hash SHA-256 ou prefixo de HWID.
 * @param {unknown} hash
 * @returns {boolean}
 */
export function isValidHwidHash(hash) {
  return typeof hash === 'string' && VALID_HASH_RE.test(hash.trim());
}

/**
 * Verifica recursivamente chaves perigosas para evitar poluição de protótipo.
 * @param {unknown} node
 * @returns {boolean}
 */
export function hasUnsafeKey(node) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node)) return node.some(hasUnsafeKey);
  if (
    Object.prototype.hasOwnProperty.call(node, '__proto__') ||
    Object.prototype.hasOwnProperty.call(node, 'constructor') ||
    Object.prototype.hasOwnProperty.call(node, 'prototype')
  ) {
    return true;
  }
  return Object.values(node).some(hasUnsafeKey);
}

/**
 * Valida um objeto de arquivo .txt importado antes de aplicar no jogo.
 * Rejeita protótipos poluídos e campos inválidos.
 * @param {string} rawText
 * @returns {object}
 */
export function parseSafeTxtPayload(rawText) {
  if (typeof rawText !== 'string' || rawText.length > 512_000) {
    throw new Error('Arquivo .txt inválido ou maior que 512 KB.');
  }

  const lines = rawText.split(/\r?\n/);
  const jsonLine = lines.find((line) => line.startsWith('PAYLOAD_JSON='));
  const rawJson = jsonLine ? jsonLine.slice('PAYLOAD_JSON='.length) : rawText;

  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Estrutura JSON inválida no arquivo .txt.');
  }

  if (hasUnsafeKey(parsed)) {
    throw new Error('Conteúdo bloqueado por segurança.');
  }

  return parsed;
}
