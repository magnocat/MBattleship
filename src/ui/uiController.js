import { FLEET_CONFIG } from '../core/battleshipEngine.js';
import { sanitizeText } from '../security/sanitizer.js';

/**
 * Controlador de interface DOM segura (sem innerHTML).
 * Gerencia HUD, legendas TTS, histórico tático, seletor de navios e modais.
 */
export class UIController {
  constructor(elements = {}) {
    this.el = elements;
  }

  setStatus(message) {
    if (this.el.statusBadge) {
      this.el.statusBadge.textContent = sanitizeText(message, 140);
    }
  }

  setSubtitle(text) {
    if (this.el.subtitleBox) {
      this.el.subtitleBox.textContent = sanitizeText(text, 220);
    }
  }

  appendLog(message) {
    if (!this.el.combatLog) return;
    const item = document.createElement('li');
    item.textContent = sanitizeText(message, 160);
    this.el.combatLog.prepend(item);
    while (this.el.combatLog.children.length > 24) {
      this.el.combatLog.removeChild(this.el.combatLog.lastElementChild);
    }
  }

  clearLog() {
    if (!this.el.combatLog) return;
    while (this.el.combatLog.firstChild) {
      this.el.combatLog.removeChild(this.el.combatLog.firstChild);
    }
  }

  renderShipSelector(afloatShips, selectedShipId, onSelect) {
    const container = this.el.shipSelector;
    if (!container) return;
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    for (const cfg of FLEET_CONFIG) {
      const ship = afloatShips.find((s) => s.id === cfg.id);
      const isAfloat = Boolean(ship);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ship-btn';
      if (cfg.id === selectedShipId) btn.classList.add('active');
      if (!isAfloat) btn.classList.add('sunk');
      btn.disabled = !isAfloat;
      btn.textContent = `${cfg.name} (${cfg.size})`;
      btn.setAttribute('aria-pressed', String(cfg.id === selectedShipId));
      btn.addEventListener('click', () => onSelect(cfg.id));
      container.appendChild(btn);
    }
  }

  updateStats(stats, hwidHash) {
    if (this.el.hwidDisplay && hwidHash) {
      this.el.hwidDisplay.textContent = `${hwidHash.slice(0, 12)}...`;
      this.el.hwidDisplay.title = hwidHash;
    }
    if (this.el.statsDisplay && stats) {
      const acc = stats.shotsFired > 0 ? Math.round((stats.hits / stats.shotsFired) * 100) : 0;
      this.el.statsDisplay.textContent = `Tiros: ${stats.shotsFired} | Acertos: ${stats.hits} (${acc}%) | Afundados: ${stats.shipsSunk}/5`;
    }
  }

  renderScoreboard(entries) {
    const list = this.el.scoreboardList;
    if (!list) return;
    while (list.firstChild) {
      list.removeChild(list.firstChild);
    }
    if (!entries || entries.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'Nenhuma partida registrada ainda.';
      list.appendChild(empty);
      return;
    }
    for (const entry of entries) {
      const li = document.createElement('li');
      const result = entry.won ? 'Vitória' : 'Derrota';
      li.textContent = `${sanitizeText(entry.player, 24)} — ${result} (${entry.shots} tiros, ${entry.biome})`;
      list.appendChild(li);
    }
  }
}
