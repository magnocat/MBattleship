import { describe, it, expect } from 'vitest';
import { BattleshipEngine } from '../src/core/battleshipEngine.js';
import { BattleshipAI } from '../src/ai/battleshipAI.js';

describe('BattleshipAI', () => {
  it('escolhe alvos ortogonais no modo Alvo após um acerto', () => {
    const engine = new BattleshipEngine();
    engine.placeShip('player', 'carrier', 'C3', 'H');
    engine.placeShip('player', 'battleship', 'A1', 'H');
    engine.placeShip('player', 'cruiser', 'A5', 'H');
    engine.placeShip('player', 'submarine', 'A7', 'H');
    engine.placeShip('player', 'destroyer', 'A9', 'H');
    engine.randomizeFleet('enemy');
    engine.startBattle();

    // Simula acerto em D3
    engine.sides.player.shotsReceived.set('D3', { hit: true, shipId: 'carrier' });

    const ai = new BattleshipAI(3);
    const next = ai.chooseTarget(engine);
    expect(['D2', 'D4', 'C3', 'E3']).toContain(next);
  });

  it('nunca repete coordenadas já atacadas', () => {
    const engine = new BattleshipEngine();
    engine.randomizeFleet('player');
    engine.randomizeFleet('enemy');
    engine.startBattle();

    const ai = new BattleshipAI(2);
    const chosen = new Set();
    for (let i = 0; i < 15; i += 1) {
      const target = ai.chooseTarget(engine);
      expect(chosen.has(target)).toBe(false);
      chosen.add(target);
      engine.sides.player.shotsReceived.set(target, { hit: false, shipId: null });
    }
  });
});
