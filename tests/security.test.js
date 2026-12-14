import { describe, it, expect } from 'vitest';
import {
  isValidCoord,
  isValidHwidHash,
  isValidOrientation,
  parseSafeTxtPayload,
  sanitizeText,
} from '../src/security/sanitizer.js';

describe('Segurança e Sanitização', () => {
  it('remove caracteres XSS de textos exibidos na interface', () => {
    expect(sanitizeText('<script>alert(1)</script>Comandante')).toBe('scriptalert(1)/scriptComandante');
  });

  it('valida coordenadas e orientações do tabuleiro', () => {
    expect(isValidCoord('A1')).toBe(true);
    expect(isValidCoord('J10')).toBe(true);
    expect(isValidCoord('Z9')).toBe(false);
    expect(isValidOrientation('H')).toBe(true);
    expect(isValidOrientation('V')).toBe(true);
    expect(isValidOrientation('X')).toBe(false);
    expect(isValidHwidHash('a'.repeat(64))).toBe(true);
  });

  it('bloqueia poluição de protótipo (__proto__ e constructor) em arquivos .txt', () => {
    const malicious = 'PAYLOAD_JSON={"__proto__":{"polluted":true}}';
    expect(() => parseSafeTxtPayload(malicious)).toThrow(/segurança/i);

    const maliciousCtor = 'PAYLOAD_JSON={"nested":{"constructor":{"x":1}}}';
    expect(() => parseSafeTxtPayload(maliciousCtor)).toThrow(/segurança/i);
  });
});
