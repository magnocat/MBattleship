/**
 * Motor oficial de Batalha Naval 10x10 (A1 até J10).
 * Gerencia posicionamento de frota, disparos, colisões, turnos e condição de vitória.
 */

export const BOARD_SIZE = 10;
export const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export const FLEET_CONFIG = [
  { id: 'carrier', name: 'Porta-Aviões', size: 5, weapon: 'airstrike' },
  { id: 'battleship', name: 'Encouraçado', size: 4, weapon: 'artillery' },
  { id: 'cruiser', name: 'Cruzador', size: 3, weapon: 'missile' },
  { id: 'submarine', name: 'Submarino', size: 3, weapon: 'torpedo' },
  { id: 'destroyer', name: 'Contratorpedeiro', size: 2, weapon: 'fast_missile' },
];

export const TOTAL_FLEET_CELLS = FLEET_CONFIG.reduce((sum, ship) => sum + ship.size, 0);

/**
 * Converte coordenada (ex: "A1", "J10") para índices { row, col } (0..9).
 * @param {string} coord
 * @returns {{ row: number, col: number } | null}
 */
export function coordToRowCol(coord) {
  if (typeof coord !== 'string') return null;
  const clean = coord.trim().toUpperCase();
  const match = /^([A-J])(10|[1-9])$/.exec(clean);
  if (!match) return null;
  const col = COL_LABELS.indexOf(match[1]);
  const row = Number.parseInt(match[2], 10) - 1;
  return { row, col };
}

/**
 * Converte índices { row, col } (0..9) para coordenada (ex: "A1").
 * @param {number} row
 * @param {number} col
 * @returns {string | null}
 */
export function rowColToCoord(row, col) {
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row >= BOARD_SIZE ||
    col < 0 ||
    col >= BOARD_SIZE
  ) {
    return null;
  }
  return `${COL_LABELS[col]}${row + 1}`;
}

function createEmptySide() {
  return {
    ships: [],
    shotsReceived: new Map(), // coord -> { hit: boolean, shipId: string | null }
  };
}

export class BattleshipEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.phase = 'setup'; // 'setup' | 'playing' | 'gameover'
    this.turn = 'player'; // 'player' | 'enemy'
    this.winner = null;
    this.moveHistory = [];
    this.sides = {
      player: createEmptySide(),
      enemy: createEmptySide(),
    };
  }

  /**
   * Calcula as células ocupadas por um navio dado o início e orientação.
   * @param {number} size
   * @param {string} startCoord
   * @param {'H'|'V'} orientation
   * @returns {string[] | null}
   */
  computeShipCells(size, startCoord, orientation) {
    const start = coordToRowCol(startCoord);
    const orient = typeof orientation === 'string' ? orientation.toUpperCase() : '';
    if (!start || (orient !== 'H' && orient !== 'V')) return null;

    const cells = [];
    for (let i = 0; i < size; i += 1) {
      const r = orient === 'V' ? start.row + i : start.row;
      const c = orient === 'H' ? start.col + i : start.col;
      const coord = rowColToCoord(r, c);
      if (!coord) return null;
      cells.push(coord);
    }
    return cells;
  }

  /**
   * Posiciona ou reposiciona um navio da frota.
   * @param {'player'|'enemy'} side
   * @param {string} shipId
   * @param {string} startCoord
   * @param {'H'|'V'} orientation
   * @returns {{ ok: boolean, reason?: string, ship?: object }}
   */
  placeShip(side, shipId, startCoord, orientation) {
    if (this.phase !== 'setup') {
      return { ok: false, reason: 'O posicionamento só é permitido antes da batalha.' };
    }
    const sideState = this.sides[side];
    if (!sideState) {
      return { ok: false, reason: 'Lado inválido.' };
    }
    const config = FLEET_CONFIG.find((s) => s.id === shipId);
    if (!config) {
      return { ok: false, reason: 'Tipo de navio desconhecido.' };
    }

    const cells = this.computeShipCells(config.size, startCoord, orientation);
    if (!cells) {
      return { ok: false, reason: 'Navio fora dos limites do tabuleiro 10x10.' };
    }

    const otherShips = sideState.ships.filter((s) => s.id !== shipId);
    const occupied = new Set(otherShips.flatMap((s) => s.cells));
    for (const cell of cells) {
      if (occupied.has(cell)) {
        return { ok: false, reason: `Colisão detectada na célula ${cell}.` };
      }
    }

    const ship = {
      id: config.id,
      name: config.name,
      size: config.size,
      weapon: config.weapon,
      orientation: orientation.toUpperCase(),
      startCoord: startCoord.toUpperCase(),
      cells,
      hits: [],
      sunk: false,
    };

    sideState.ships = [...otherShips, ship];
    return { ok: true, ship };
  }

  /**
   * Remove um navio posicionado na fase de setup.
   * @param {'player'|'enemy'} side
   * @param {string} shipId
   */
  removeShip(side, shipId) {
    if (this.phase !== 'setup') return false;
    const sideState = this.sides[side];
    if (!sideState) return false;
    const before = sideState.ships.length;
    sideState.ships = sideState.ships.filter((s) => s.id !== shipId);
    return sideState.ships.length !== before;
  }

  /**
   * Posiciona aleatoriamente todos os 5 navios de um lado.
   * @param {'player'|'enemy'} side
   * @param {() => number} rng
   */
  randomizeFleet(side, rng = Math.random) {
    const sideState = this.sides[side];
    if (!sideState) return false;
    sideState.ships = [];

    for (const config of FLEET_CONFIG) {
      let placed = false;
      for (let attempt = 0; attempt < 200; attempt += 1) {
        const orientation = rng() < 0.5 ? 'H' : 'V';
        const row = Math.floor(rng() * BOARD_SIZE);
        const col = Math.floor(rng() * BOARD_SIZE);
        const coord = rowColToCoord(row, col);
        const res = this.placeShip(side, config.id, coord, orientation);
        if (res.ok) {
          placed = true;
          break;
        }
      }
      if (!placed) {
        return false;
      }
    }
    return true;
  }

  /**
   * Verifica se os 5 navios do lado estão posicionados.
   * @param {'player'|'enemy'} side
   * @returns {boolean}
   */
  isFleetReady(side) {
    const sideState = this.sides[side];
    if (!sideState) return false;
    return sideState.ships.length === FLEET_CONFIG.length;
  }

  /**
   * Inicia a batalha após os dois lados posicionarem suas frotas.
   * @returns {{ ok: boolean, reason?: string }}
   */
  startBattle() {
    if (!this.isFleetReady('player') || !this.isFleetReady('enemy')) {
      return { ok: false, reason: 'As duas frotas precisam ter os 5 navios posicionados.' };
    }
    this.phase = 'playing';
    this.turn = 'player';
    this.winner = null;
    return { ok: true };
  }

  /**
   * Retorna os navios ainda flutuando de um lado.
   * @param {'player'|'enemy'} side
   */
  getAfloatShips(side) {
    const sideState = this.sides[side];
    if (!sideState) return [];
    return sideState.ships.filter((s) => !s.sunk);
  }

  /**
   * Seleciona o navio atacante válido (escolhido pelo jogador ou próximo disponível).
   * @param {'player'|'enemy'} side
   * @param {string | null} preferredShipId
   */
  resolveAttackerShip(side, preferredShipId = null) {
    const afloat = this.getAfloatShips(side);
    if (afloat.length === 0) return null;
    if (preferredShipId) {
      const found = afloat.find((s) => s.id === preferredShipId);
      if (found) return found;
    }
    return afloat[0];
  }

  /**
   * Executa um disparo contra o tabuleiro adversário.
   * @param {'player'|'enemy'} attackerSide
   * @param {string} targetCoord
   * @param {string | null} preferredShipId
   */
  fire(attackerSide, targetCoord, preferredShipId = null) {
    if (this.phase !== 'playing') {
      return { valid: false, reason: 'A partida não está em andamento.' };
    }
    if (this.turn !== attackerSide) {
      return { valid: false, reason: 'Não é o turno deste jogador.' };
    }
    const rc = coordToRowCol(targetCoord);
    if (!rc) {
      return { valid: false, reason: 'Coordenada inválida. Use de A1 até J10.' };
    }
    const coord = rowColToCoord(rc.row, rc.col);
    const defenderSide = attackerSide === 'player' ? 'enemy' : 'player';
    const defender = this.sides[defenderSide];

    if (defender.shotsReceived.has(coord)) {
      return { valid: false, reason: `A coordenada ${coord} já foi atacada.` };
    }

    const attackerShip = this.resolveAttackerShip(attackerSide, preferredShipId);
    const hitShip = defender.ships.find((s) => s.cells.includes(coord)) || null;
    const hit = Boolean(hitShip);

    defender.shotsReceived.set(coord, {
      hit,
      shipId: hitShip ? hitShip.id : null,
    });

    let sunk = false;
    let sunkShip = null;
    if (hitShip) {
      if (!hitShip.hits.includes(coord)) {
        hitShip.hits.push(coord);
      }
      if (hitShip.hits.length >= hitShip.size) {
        hitShip.sunk = true;
        sunk = true;
        sunkShip = {
          id: hitShip.id,
          name: hitShip.name,
          size: hitShip.size,
          cells: [...hitShip.cells],
          orientation: hitShip.orientation,
        };
      }
    }

    const allSunk = defender.ships.every((s) => s.sunk);
    if (allSunk) {
      this.phase = 'gameover';
      this.winner = attackerSide;
    } else {
      this.turn = defenderSide;
    }

    const event = {
      valid: true,
      attackerSide,
      defenderSide,
      coord,
      row: rc.row,
      col: rc.col,
      hit,
      sunk,
      sunkShip,
      gameOver: allSunk,
      winner: this.winner,
      attackerShip: attackerShip
        ? { id: attackerShip.id, name: attackerShip.name, weapon: attackerShip.weapon }
        : null,
      nextTurn: this.turn,
      turnNumber: this.moveHistory.length + 1,
    };

    this.moveHistory.push(event);
    return event;
  }

  /**
   * Inicia batalha em modo P2P (apenas frota local posicionada).
   * @param {'player'|'enemy'} startingTurn
   */
  startP2PBattle(startingTurn = 'player') {
    if (!this.isFleetReady('player')) {
      return { ok: false, reason: 'Posicione seus 5 navios antes de iniciar.' };
    }
    this.sides.enemy = createEmptySide();
    this.phase = 'playing';
    this.turn = startingTurn;
    this.winner = null;
    return { ok: true };
  }

  /**
   * Resolve um tiro recebido do oponente P2P contra a frota local.
   * @param {string} targetCoord
   */
  resolveIncomingP2PShot(targetCoord) {
    if (this.phase !== 'playing') {
      return { valid: false, reason: 'Partida não está em andamento.' };
    }
    const rc = coordToRowCol(targetCoord);
    if (!rc) return { valid: false, reason: 'Coordenada inválida.' };
    const coord = rowColToCoord(rc.row, rc.col);
    const defender = this.sides.player;

    if (defender.shotsReceived.has(coord)) {
      return { valid: false, reason: `Coordenada ${coord} já atacada.` };
    }

    const hitShip = defender.ships.find((s) => s.cells.includes(coord)) || null;
    const hit = Boolean(hitShip);
    defender.shotsReceived.set(coord, { hit, shipId: hitShip ? hitShip.id : null });

    let sunk = false;
    let sunkShip = null;
    if (hitShip) {
      if (!hitShip.hits.includes(coord)) hitShip.hits.push(coord);
      if (hitShip.hits.length >= hitShip.size) {
        hitShip.sunk = true;
        sunk = true;
        sunkShip = {
          id: hitShip.id,
          name: hitShip.name,
          size: hitShip.size,
          cells: [...hitShip.cells],
          orientation: hitShip.orientation,
        };
      }
    }

    const allSunk = defender.ships.every((s) => s.sunk);
    if (allSunk) {
      this.phase = 'gameover';
      this.winner = 'enemy';
    } else {
      this.turn = 'player';
    }

    const event = {
      valid: true,
      attackerSide: 'enemy',
      defenderSide: 'player',
      coord,
      row: rc.row,
      col: rc.col,
      hit,
      sunk,
      sunkShip,
      gameOver: allSunk,
      winner: this.winner,
      attackerShip: { id: 'cruiser', name: 'Frota Inimiga', weapon: 'missile' },
      nextTurn: this.turn,
      turnNumber: this.moveHistory.length + 1,
    };
    this.moveHistory.push(event);
    return event;
  }

  /**
   * Registra o resultado retornado pelo oponente P2P no radar de ataque local.
   * @param {string} targetCoord
   * @param {object} result
   * @param {string|null} preferredShipId
   */
  recordOutgoingP2PResult(targetCoord, result, preferredShipId = null) {
    const rc = coordToRowCol(targetCoord);
    if (!rc) return null;
    const coord = rowColToCoord(rc.row, rc.col);
    const enemySide = this.sides.enemy;
    const attackerShip = this.resolveAttackerShip('player', preferredShipId);

    enemySide.shotsReceived.set(coord, {
      hit: Boolean(result.hit),
      shipId: result.sunkShip ? result.sunkShip.id : null,
    });

    if (result.sunk && result.sunkShip) {
      const existing = enemySide.ships.find((s) => s.id === result.sunkShip.id);
      if (!existing) {
        enemySide.ships.push({
          ...result.sunkShip,
          hits: [...result.sunkShip.cells],
          sunk: true,
        });
      }
    }

    if (result.gameOver) {
      this.phase = 'gameover';
      this.winner = 'player';
    } else {
      this.turn = 'enemy';
    }

    const event = {
      valid: true,
      attackerSide: 'player',
      defenderSide: 'enemy',
      coord,
      row: rc.row,
      col: rc.col,
      hit: Boolean(result.hit),
      sunk: Boolean(result.sunk),
      sunkShip: result.sunkShip || null,
      gameOver: Boolean(result.gameOver),
      winner: this.winner,
      attackerShip: attackerShip
        ? { id: attackerShip.id, name: attackerShip.name, weapon: attackerShip.weapon }
        : null,
      nextTurn: this.turn,
      turnNumber: this.moveHistory.length + 1,
    };
    this.moveHistory.push(event);
    return event;
  }

  /**
   * Retorna matriz 10x10 para renderização do Radar 2D.
   * @param {'player'|'enemy'} side
   * @param {boolean} revealShips
   */
  getBoardMatrix(side, revealShips = false) {
    const sideState = this.sides[side];
    const matrix = Array.from({ length: BOARD_SIZE }, (_, row) =>
      Array.from({ length: BOARD_SIZE }, (_, col) => ({
        coord: rowColToCoord(row, col),
        row,
        col,
        hasShip: false,
        shipId: null,
        shot: false,
        hit: false,
        sunk: false,
      }))
    );

    const sunkShipIds = new Set(sideState.ships.filter((s) => s.sunk).map((s) => s.id));

    for (const ship of sideState.ships) {
      for (const cell of ship.cells) {
        const rc = coordToRowCol(cell);
        if (!rc) continue;
        const entry = matrix[rc.row][rc.col];
        if (revealShips || ship.sunk) {
          entry.hasShip = true;
          entry.shipId = ship.id;
        }
        if (sunkShipIds.has(ship.id)) {
          entry.sunk = true;
        }
      }
    }

    for (const [coord, shotInfo] of sideState.shotsReceived.entries()) {
      const rc = coordToRowCol(coord);
      if (!rc) continue;
      const entry = matrix[rc.row][rc.col];
      entry.shot = true;
      entry.hit = shotInfo.hit;
      if (shotInfo.shipId && sunkShipIds.has(shotInfo.shipId)) {
        entry.sunk = true;
      }
    }

    return matrix;
  }

  /**
   * Serializa o estado completo do motor para persistência.
   */
  serialize() {
    const serializeSide = (sideState) => ({
      ships: sideState.ships.map((s) => ({
        ...s,
        cells: [...s.cells],
        hits: [...s.hits],
      })),
      shotsReceived: Array.from(sideState.shotsReceived.entries()),
    });

    return {
      phase: this.phase,
      turn: this.turn,
      winner: this.winner,
      moveHistory: this.moveHistory.map((m) => ({ ...m })),
      sides: {
        player: serializeSide(this.sides.player),
        enemy: serializeSide(this.sides.enemy),
      },
    };
  }

  /**
   * Restaura o motor a partir de um objeto serializado.
   * @param {object} data
   */
  restore(data) {
    if (!data || typeof data !== 'object' || !data.sides) {
      throw new Error('Dados do motor inválidos para restauração.');
    }

    const restoreSide = (rawSide) => ({
      ships: Array.isArray(rawSide?.ships)
        ? rawSide.ships.map((s) => ({
            ...s,
            cells: [...s.cells],
            hits: [...s.hits],
          }))
        : [],
      shotsReceived: new Map(Array.isArray(rawSide?.shotsReceived) ? rawSide.shotsReceived : []),
    });

    this.phase = data.phase || 'setup';
    this.turn = data.turn || 'player';
    this.winner = data.winner || null;
    this.moveHistory = Array.isArray(data.moveHistory) ? data.moveHistory.map((m) => ({ ...m })) : [];
    this.sides = {
      player: restoreSide(data.sides.player),
      enemy: restoreSide(data.sides.enemy),
    };
  }
}
