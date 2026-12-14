import { FLEET_CONFIG } from '../core/battleshipEngine.js';
import { sanitizeText } from '../security/sanitizer.js';
import { createShipIcon } from './shipIcons.js';

/**
 * Controlador de interface DOM segura (sem innerHTML).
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

  setP2PHeader(localName, remoteName, active) {
    if (!this.el.p2pBanner) return;
    if (!active) {
      this.el.p2pBanner.hidden = true;
      return;
    }
    this.el.p2pBanner.hidden = false;
    const l = sanitizeText(localName || 'Comandante', 24);
    const r = sanitizeText(remoteName || 'Aguardando Oponente...', 24);
    this.el.p2pBanner.textContent = `P2P: Frota Azul (${l}) vs Frota Vermelha (${r})`;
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

  renderShipSelector(phase, playerShips, afloatShips, selectedShipId, onSelect) {
    const container = this.el.shipSelector;
    if (!container) return;
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }

    for (const cfg of FLEET_CONFIG) {
      const placed = playerShips.find((s) => s.id === cfg.id);
      const isAfloat = afloatShips.some((s) => s.id === cfg.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ship-btn';
      if (cfg.id === selectedShipId) btn.classList.add('active');
      if (phase === 'setup' && placed) btn.classList.add('placed');
      if (phase !== 'setup' && !isAfloat) btn.classList.add('sunk');
      btn.disabled = phase !== 'setup' && !isAfloat;

      btn.appendChild(createShipIcon(cfg.id));

      const label = document.createElement('span');
      const statusTag = phase === 'setup' ? (placed ? ' ✓' : ' •') : '';
      label.textContent = `${cfg.name} (${cfg.size})${statusTag}`;
      btn.appendChild(label);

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

  showResultModal({ won, captainName, shots, hits, biome }) {
    const modal = this.el.resultModal;
    if (!modal) return;
    const acc = shots > 0 ? Math.round((hits / shots) * 100) : 0;
    this.el.resultTitle.textContent = won
      ? `VITÓRIA DO CAPITÃO ${sanitizeText(captainName, 24).toUpperCase()}!`
      : `DERROTA DA FROTA DE ${sanitizeText(captainName, 24).toUpperCase()}`;
    this.el.resultSummary.textContent = won
      ? `Frota inimiga neutralizada com ${shots} tiros (${acc}% de precisão) no bioma ${biome}.`
      : `Todos os navios aliados foram afundados após ${shots} disparos.`;
    modal.classList.toggle('victory', won);
    modal.hidden = false;
  }

  hideResultModal() {
    if (this.el.resultModal) this.el.resultModal.hidden = true;
  }
}
