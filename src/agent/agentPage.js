import { BattleshipEngine } from '../core/battleshipEngine.js';
import { createInitialGameState } from '../core/gameState.js';
import { BattleshipAI } from '../ai/battleshipAI.js';
import { registerAgentLayer } from './webmcp.js';
import { loadScoreboard } from '../storage/scoreboard.js';
import { formatTxtRecord } from '../storage/txtStorage.js';
import { getOrCreateHwidHash } from '../storage/hwid.js';

const engine = new BattleshipEngine();
const gameState = createInitialGameState();
const ai = new BattleshipAI(2);

function initHeadlessFleet() {
  engine.reset();
  engine.randomizeFleet('player');
  engine.randomizeFleet('enemy');
  engine.startBattle();
}

initHeadlessFleet();

const outputEl = document.getElementById('agent-output');
function updateOutput(data) {
  if (outputEl) {
    outputEl.textContent = JSON.stringify(data, null, 2);
  }
}

async function fireAt(coord, shipId = null) {
  const res = engine.fire('player', coord, shipId);
  if (res.valid && !res.gameOver && engine.turn === 'enemy') {
    const aiCoord = ai.chooseTarget(engine);
    engine.fire('enemy', aiCoord);
  }
  updateOutput({ shot: res, state: engine.serialize() });
  return res;
}

function startNewGame({ mode = 'ai', biome = 'calm_sea', seed = null } = {}) {
  gameState.mode = mode;
  gameState.biome = biome;
  if (typeof seed === 'number') gameState.seed = seed;
  initHeadlessFleet();
  updateOutput({ started: true, biome: gameState.biome, seed: gameState.seed });
}

getOrCreateHwidHash().then((hwid) => {
  registerAgentLayer({
    engine,
    gameState,
    fireAt,
    startNewGame,
    getScoreboard: () => loadScoreboard(),
    exportTxt: () => formatTxtRecord('MATCH', hwid, engine.serialize()),
  });
  updateOutput({ ready: true, hwid, phase: engine.phase });
});
