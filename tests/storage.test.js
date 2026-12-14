import { describe, it, expect, beforeEach } from 'vitest';
import { formatTxtRecord, loadMatchTxt, saveMatchTxt } from '../src/storage/txtStorage.js';
import { computeSha256 } from '../src/storage/hwid.js';

describe('Armazenamento em Texto Puro (.txt) e HWID', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('salva e restaura estado da partida em texto puro com PAYLOAD_JSON', () => {
    const hwid = 'a'.repeat(64);
    const snapshot = { phase: 'playing', turn: 'player', seed: 42 };
    const txt = saveMatchTxt(hwid, snapshot);
    expect(txt).toContain('PAYLOAD_JSON=');
    const loaded = loadMatchTxt(hwid);
    expect(loaded).toEqual(snapshot);
  });

  it('gera hash SHA-256 determinístico para commit-reveal e HWID', async () => {
    const h1 = await computeSha256('mbattleship-test');
    const h2 = await computeSha256('mbattleship-test');
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
    expect(formatTxtRecord('PROFILE', h1, { elo: 1000 })).toContain(`HWID_HASH=${h1}`);
  });
});
