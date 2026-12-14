import { BOARD_SIZE, COL_LABELS, rowColToCoord } from '../core/battleshipEngine.js';

/**
 * Paletas dedicadas: Aliado em Azul, Inimigo em Vermelho, além de modos de Daltonismo.
 */
export const RADAR_PALETTES = {
  default_ally: {
    bg: '#06192c',
    grid: '#164e78',
    sweep: 'rgba(56, 189, 248, 0.16)',
    text: '#bae6fd',
    ship: '#38bdf8',
    shipBorder: '#e0f2fe',
    miss: '#64748b',
    hit: '#f97316',
    hitBorder: '#fef08a',
    sunk: '#ef4444',
    sunkBorder: '#ffffff',
    cursor: '#fde047',
  },
  default_enemy: {
    bg: '#21090e',
    grid: '#5c1922',
    sweep: 'rgba(248, 113, 113, 0.18)',
    text: '#fecaca',
    ship: '#ef4444',
    shipBorder: '#fee2e2',
    miss: '#64748b',
    hit: '#facc15',
    hitBorder: '#450a0a',
    sunk: '#dc2626',
    sunkBorder: '#ffffff',
    cursor: '#fde047',
  },
  protanopia: {
    bg: '#071426',
    grid: '#1d3b5c',
    sweep: 'rgba(56, 189, 248, 0.18)',
    text: '#e0f2fe',
    ship: '#60a5fa',
    shipBorder: '#dbeafe',
    miss: '#94a3b8',
    hit: '#eab308',
    hitBorder: '#0f172a',
    sunk: '#f59e0b',
    sunkBorder: '#ffffff',
    cursor: '#ffffff',
  },
  deuteranopia: {
    bg: '#0a1628',
    grid: '#23456b',
    sweep: 'rgba(96, 165, 250, 0.18)',
    text: '#e0f2fe',
    ship: '#38bdf8',
    shipBorder: '#e0f2fe',
    miss: '#9ca3af',
    hit: '#facc15',
    hitBorder: '#1e293b',
    sunk: '#fb923c',
    sunkBorder: '#ffffff',
    cursor: '#ffffff',
  },
  tritanopia: {
    bg: '#130f1c',
    grid: '#382c4d',
    sweep: 'rgba(244, 114, 182, 0.16)',
    text: '#fce7f3',
    ship: '#2dd4bf',
    shipBorder: '#ccfbf1',
    miss: '#94a3b8',
    hit: '#fb7185',
    hitBorder: '#fff1f2',
    sunk: '#e11d48',
    sunkBorder: '#ffffff',
    cursor: '#fde047',
  },
  high_contrast: {
    bg: '#000000',
    grid: '#52525b',
    sweep: 'rgba(255, 255, 255, 0.14)',
    text: '#ffffff',
    ship: '#00ffff',
    shipBorder: '#ffffff',
    miss: '#a1a1aa',
    hit: '#ffff00',
    hitBorder: '#000000',
    sunk: '#ff00ff',
    sunkBorder: '#ffffff',
    cursor: '#00ff00',
  },
};

export class Radar2D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = options.mode || 'enemy'; // 'ally' | 'enemy'
    this.paletteName = options.palette || 'default';
    this.onCellActivate = options.onCellActivate || (() => {});
    this.onCursorMove = options.onCursorMove || (() => {});
    this.onCellHover = options.onCellHover || (() => {});
    this.onRightClick = options.onRightClick || (() => {});
    this.cursor = { row: 0, col: 0 };
    this.matrix = [];
    this.sweepAngle = 0;
    this.lightMode = false;
    this.previewCells = [];
    this.previewValid = true;
    this.animFrame = null;

    this._bindEvents();
  }

  _resolvePalette() {
    if (this.paletteName === 'default') {
      return this.mode === 'ally' ? RADAR_PALETTES.default_ally : RADAR_PALETTES.default_enemy;
    }
    return RADAR_PALETTES[this.paletteName] || RADAR_PALETTES.default_enemy;
  }

  setMatrix(matrix) {
    this.matrix = matrix;
    this.render();
  }

  setPalette(paletteName) {
    this.paletteName = paletteName || 'default';
    this.render();
  }

  setLightMode(enabled) {
    this.lightMode = Boolean(enabled);
    this.render();
  }

  setPreview(cells = [], valid = true) {
    this.previewCells = cells;
    this.previewValid = valid;
    this.render();
  }

  startSweepLoop() {
    if (this.animFrame) return;
    const step = () => {
      if (!this.lightMode && this.mode === 'enemy') {
        this.sweepAngle = (this.sweepAngle + 0.025) % (Math.PI * 2);
      }
      this.render();
      this.animFrame = requestAnimationFrame(step);
    };
    this.animFrame = requestAnimationFrame(step);
  }

  stopSweepLoop() {
    if (this.animFrame) {
      cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
    }
  }

  _getMetrics() {
    const pad = 26;
    const size = Math.min(this.canvas.width, this.canvas.height) - pad * 1.4;
    const cell = size / BOARD_SIZE;
    return { pad, size, cell };
  }

  _eventToRowCol(ev) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = (ev.clientX - rect.left) * scaleX;
    const y = (ev.clientY - rect.top) * scaleY;
    const { pad, cell } = this._getMetrics();
    const col = Math.floor((x - pad) / cell);
    const row = Math.floor((y - pad) / cell);
    if (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
      return { row, col, coord: rowColToCoord(row, col) };
    }
    return null;
  }

  _bindEvents() {
    this.canvas.setAttribute('tabindex', '0');
    this.canvas.setAttribute('role', 'grid');

    this.canvas.addEventListener('mousemove', (ev) => {
      const hit = this._eventToRowCol(ev);
      this.onCellHover(hit ? hit.coord : null);
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.onCellHover(null);
    });

    this.canvas.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      this.onRightClick();
      const hit = this._eventToRowCol(ev);
      if (hit) this.onCellHover(hit.coord);
    });

    this.canvas.addEventListener('click', (ev) => {
      const hit = this._eventToRowCol(ev);
      if (hit) {
        this.cursor = { row: hit.row, col: hit.col };
        this.onCursorMove(hit.coord, this._describeCell(hit.row, hit.col));
        this.onCellActivate(hit.coord);
        this.render();
      }
    });

    this.canvas.addEventListener('keydown', (ev) => {
      let moved = false;
      if (ev.key === 'ArrowUp' && this.cursor.row > 0) {
        this.cursor.row -= 1;
        moved = true;
      } else if (ev.key === 'ArrowDown' && this.cursor.row < BOARD_SIZE - 1) {
        this.cursor.row += 1;
        moved = true;
      } else if (ev.key === 'ArrowLeft' && this.cursor.col > 0) {
        this.cursor.col -= 1;
        moved = true;
      } else if (ev.key === 'ArrowRight' && this.cursor.col < BOARD_SIZE - 1) {
        this.cursor.col += 1;
        moved = true;
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        const coord = rowColToCoord(this.cursor.row, this.cursor.col);
        this.onCellActivate(coord);
        return;
      }

      if (moved) {
        ev.preventDefault();
        const coord = rowColToCoord(this.cursor.row, this.cursor.col);
        this.onCursorMove(coord, this._describeCell(this.cursor.row, this.cursor.col));
        this.onCellHover(coord);
        this.render();
      }
    });
  }

  _describeCell(row, col) {
    const cell = this.matrix?.[row]?.[col];
    if (!cell) return 'vazio';
    if (cell.sunk) return 'navio afundado';
    if (cell.shot && cell.hit) return 'acerto';
    if (cell.shot && !cell.hit) return 'água';
    if (cell.hasShip) return 'navio aliado';
    return 'não explorado';
  }

  render() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const p = this._resolvePalette();
    const { pad, size, cell } = this._getMetrics();

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    ctx.fillStyle = p.text;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < BOARD_SIZE; i += 1) {
      ctx.fillText(COL_LABELS[i], pad + i * cell + cell / 2, pad / 2);
      ctx.fillText(String(i + 1), pad / 2, pad + i * cell + cell / 2);
    }

    if (this.mode === 'enemy' && !this.lightMode) {
      const cx = pad + size / 2;
      const cy = pad + size / 2;
      const radius = size * 0.48;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, this.sweepAngle, this.sweepAngle + 0.55);
      ctx.closePath();
      ctx.fillStyle = p.sweep;
      ctx.fill();

      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      for (const frac of [0.33, 0.66, 0.98]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * frac, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let r = 0; r < BOARD_SIZE; r += 1) {
      for (let c = 0; c < BOARD_SIZE; c += 1) {
        const x = pad + c * cell;
        const y = pad + r * cell;
        const data = this.matrix?.[r]?.[c];
        const coord = rowColToCoord(r, c);

        ctx.strokeStyle = p.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cell, cell);

        if (this.previewCells.includes(coord)) {
          ctx.fillStyle = this.previewValid ? 'rgba(34, 211, 238, 0.45)' : 'rgba(239, 68, 68, 0.55)';
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        }

        if (!data) continue;

        if (data.hasShip && !data.sunk) {
          ctx.fillStyle = p.ship;
          ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
          ctx.strokeStyle = p.shipBorder;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
        }

        if (data.sunk) {
          ctx.fillStyle = p.sunk;
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.strokeStyle = p.sunkBorder;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
          const cx = x + cell / 2;
          const cy = y + cell / 2;
          ctx.beginPath();
          ctx.moveTo(cx, y + 5);
          ctx.lineTo(cx, y + cell - 5);
          ctx.moveTo(x + 5, cy);
          ctx.lineTo(x + cell - 5, cy);
          ctx.stroke();
        } else if (data.shot && data.hit) {
          ctx.strokeStyle = p.hitBorder;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x + 5, y + 5);
          ctx.lineTo(x + cell - 5, y + cell - 5);
          ctx.moveTo(x + cell - 5, y + 5);
          ctx.lineTo(x + 5, y + cell - 5);
          ctx.stroke();

          ctx.strokeStyle = p.hit;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 5, y + 5);
          ctx.lineTo(x + cell - 5, y + cell - 5);
          ctx.moveTo(x + cell - 5, y + 5);
          ctx.lineTo(x + 5, y + cell - 5);
          ctx.stroke();
        } else if (data.shot && !data.hit) {
          ctx.fillStyle = p.miss;
          ctx.beginPath();
          ctx.arc(x + cell / 2, y + cell / 2, Math.max(3, cell * 0.16), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const cx = pad + this.cursor.col * cell;
    const cy = pad + this.cursor.row * cell;
    ctx.strokeStyle = p.cursor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx + 1, cy + 1, cell - 2, cell - 2);
  }
}
