import { BOARD_SIZE, FLEET_CONFIG, coordToRowCol, rowColToCoord } from '../core/battleshipEngine.js';

/**
 * IA Adaptativa de Batalha Naval em dois modos:
 * 1. Modo Caça (Hunt): aleatório -> paridade -> mapa de calor probabilístico.
 * 2. Modo Alvo (Target): prioriza vizinhos ortogonais após acerto até afundar o navio.
 */
export class BattleshipAI {
  constructor(level = 1) {
    this.level = level; // 1 | 2 | 3
  }

  setLevel(level) {
    this.level = Math.max(1, Math.min(3, Number(level) || 1));
  }

  /**
   * Escolhe a próxima coordenada de ataque no tabuleiro do jogador.
   * @param {import('../core/battleshipEngine.js').BattleshipEngine} engine
   * @returns {string}
   */
  chooseTarget(engine) {
    const playerSide = engine.sides.player;
    const shots = playerSide.shotsReceived;

    // 1. Modo Alvo: busca células atingidas pertencentes a navios ainda não afundados
    const sunkShipIds = new Set(playerSide.ships.filter((s) => s.sunk).map((s) => s.id));
    const activeHits = [];
    for (const [coord, info] of shots.entries()) {
      if (info.hit && (!info.shipId || !sunkShipIds.has(info.shipId))) {
        activeHits.push(coord);
      }
    }

    if (activeHits.length > 0) {
      const target = this._chooseOrthogonalTarget(activeHits, shots);
      if (target) return target;
    }

    // 2. Modo Caça
    if (this.level >= 3) {
      return this._chooseHeatmapTarget(playerSide, shots);
    }
    if (this.level === 2) {
      return this._chooseParityTarget(shots);
    }
    return this._chooseRandomTarget(shots);
  }

  _chooseOrthogonalTarget(activeHits, shots) {
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    const candidates = new Set();

    for (const coord of activeHits) {
      const rc = coordToRowCol(coord);
      if (!rc) continue;
      for (const [dr, dc] of dirs) {
        const next = rowColToCoord(rc.row + dr, rc.col + dc);
        if (next && !shots.has(next)) {
          candidates.add(next);
        }
      }
    }

    const list = Array.from(candidates);
    if (list.length === 0) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  _chooseRandomTarget(shots) {
    const available = [];
    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let c = 0; c < BOARD_SIZE; c += 1) {
        const coord = rowColToCoord(r, c);
        if (!shots.has(coord)) available.push(coord);
      }
    }
    return available[Math.floor(Math.random() * available.length)] || 'A1';
  }

  _chooseParityTarget(shots) {
    const parity = [];
    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let c = 0; c < BOARD_SIZE; c += 1) {
        if ((r + c) % 2 === 0) {
          const coord = rowColToCoord(r, c);
          if (!shots.has(coord)) parity.push(coord);
        }
      }
    }
    if (parity.length > 0) {
      return parity[Math.floor(Math.random() * parity.length)];
    }
    return this._chooseRandomTarget(shots);
  }

  _chooseHeatmapTarget(playerSide, shots) {
    const heat = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
    const afloatSizes = playerSide.ships.length > 0
      ? playerSide.ships.filter((s) => !s.sunk).map((s) => s.size)
      : FLEET_CONFIG.map((s) => s.size);

    for (const size of afloatSizes) {
      for (let r = 0; r < BOARD_SIZE; r += 1) {
        for (let c = 0; c < BOARD_SIZE; c += 1) {
          // Horizontal
          if (c + size <= BOARD_SIZE) {
            let valid = true;
            for (let k = 0; k < size; k += 1) {
              const info = shots.get(rowColToCoord(r, c + k));
              if (info && !info.hit) {
                valid = false;
                break;
              }
            }
            if (valid) {
              for (let k = 0; k < size; k += 1) heat[r][c + k] += 1;
            }
          }
          // Vertical
          if (r + size <= BOARD_SIZE) {
            let valid = true;
            for (let k = 0; k < size; k += 1) {
              const info = shots.get(rowColToCoord(r + k, c));
              if (info && !info.hit) {
                valid = false;
                break;
              }
            }
            if (valid) {
              for (let k = 0; k < size; k += 1) heat[r + k][c] += 1;
            }
          }
        }
      }
    }

    let bestScore = -1;
    let bestCoords = [];
    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let c = 0; c < BOARD_SIZE; c += 1) {
        const coord = rowColToCoord(r, c);
        if (shots.has(coord)) continue;
        if (heat[r][c] > bestScore) {
          bestScore = heat[r][c];
          bestCoords = [coord];
        } else if (heat[r][c] === bestScore) {
          bestCoords.push(coord);
        }
      }
    }

    if (bestCoords.length === 0) return this._chooseRandomTarget(shots);
    return bestCoords[Math.floor(Math.random() * bestCoords.length)];
  }
}
