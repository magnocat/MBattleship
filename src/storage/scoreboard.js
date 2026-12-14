import { parseSafeTxtPayload, sanitizeText } from '../security/sanitizer.js';
import { formatTxtRecord } from './txtStorage.js';

const SCOREBOARD_KEY = 'mbattleship_scoreboard_txt';

export function loadScoreboard() {
  try {
    const raw = localStorage.getItem(SCOREBOARD_KEY);
    if (!raw) return [];
    const parsed = parseSafeTxtPayload(raw);
    return Array.isArray(parsed.entries) ? parsed.entries : [];
  } catch {
    return [];
  }
}

export function addScoreboardEntry(hwidHash, entry) {
  const current = loadScoreboard();
  const cleanEntry = {
    player: sanitizeText(entry.player || 'Comandante', 24) || 'Comandante',
    won: Boolean(entry.won),
    shots: Number(entry.shots) || 0,
    biome: sanitizeText(entry.biome || 'calm_sea', 32),
    date: new Date().toISOString(),
  };
  const updated = [cleanEntry, ...current].slice(0, 20);
  const txt = formatTxtRecord('SCOREBOARD', hwidHash, { entries: updated });
  try {
    localStorage.setItem(SCOREBOARD_KEY, txt);
  } catch {
    // Ignora falha de cota
  }
  return updated;
}
