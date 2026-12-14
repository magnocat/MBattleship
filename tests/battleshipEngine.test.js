import { describe, it, expect } from 'vitest';
import { BattleshipEngine, coordToRowCol, rowColToCoord } from '../src/core/battleshipEngine.js';

describe('BattleshipEngine', () => {
  it('converte coordenadas A1 até J10 corretamente', () => {
    expect(coordToRowCol('A1')).toEqual({ row: 0, col: 0 });
    expect(coordToRowCol('J10')).toEqual({ row: 9, col: 9 });
    expect(coordToRowCol('K1')).toBeNull();
    expect(rowColToCoord(0, 0)).toBe('A1');
    expect(rowColToCoord(9, 9)).toBe('J10');
  });

  it('impede sobreposição e posicionamento fora do tabuleiro', () => {
    const engine = new BattleshipEngine();
    expect(engine.placeShip('player', 'carrier', 'A1', 'H').ok).toBe(true);
    expect(engine.placeShip('player', 'battleship', 'B1', 'V').ok).toBe(false);
    expect(engine.placeShip('player', 'battleship', 'H1', 'H').ok).toBe(false);
  });

  it('valida turnos, acertos, afundamento e vitória completa', () => {
    const engine = new BattleshipEngine();
    engine.randomizeFleet('player');
    engine.randomizeFleet('enemy');
    expect(engine.startBattle().ok).toBe(true);

    const enemyCells = engine.sides.enemy.ships.flatMap((s) => s.cells);
    let lastEvent = null;

    for (let i = 0; i < enemyCells.length; i += 1) {
      lastEvent = engine.fire('player', enemyCells[i]);
      expect(lastEvent.valid).toBe(true);
      expect(lastEvent.hit).toBe(true);
      if (!lastEvent.gameOver) {
        // Simula turno do inimigo em células sequenciais válidas
        const r = Math.floor(i / 10);
        const c = i % 10;
        const coord = rowColToCoord(r, c);
        if (!engine.sides.player.shotsReceived.has(coord)) {
          engine.fire('enemy', coord);
        }
      }
    }

    expect(lastEvent.gameOver).toBe(true);
    expect(lastEvent.winner).toBe('player');
  });

  it('resolve tiros P2P descentralizados e alterna turnos corretamente', () => {
    const host = new BattleshipEngine();
    const guest = new BattleshipEngine();
    host.randomizeFleet('player');
    guest.randomizeFleet('player');

    expect(host.startP2PBattle('player').ok).toBe(true);
    expect(guest.startP2PBattle('enemy').ok).toBe(true);

    const targetCoord = guest.sides.player.ships[0].cells[0];
    const hitRes = guest.resolveIncomingP2PShot(targetCoord);
    expect(hitRes.valid).toBe(true);
    expect(hitRes.hit).toBe(true);
    expect(hitRes.sunk).toBe(false);
    expect(guest.turn).toBe('player'); // Agora é a vez do guest

    const hostRecorded = host.recordOutgoingP2PResult(targetCoord, hitRes, 'destroyer');
    expect(hostRecorded.hit).toBe(true);
    expect(host.turn).toBe('enemy'); // Host aguarda o guest
  });
});
