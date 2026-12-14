import './style.css';
import { BattleshipEngine, FLEET_CONFIG, coordToRowCol } from './core/battleshipEngine.js';
import {
  BIOMES,
  COLORBLIND_MODES,
  createInitialGameState,
  restoreGameSnapshot,
  serializeGameSnapshot,
} from './core/gameState.js';
import { SceneManager } from './rendering/sceneManager.js';
import { buildProceduralShip } from './ships/shipBuilder.js';
import { ShipAnimator } from './ships/shipAnimator.js';
import { Radar2D } from './ui/radar2D.js';
import { UIController } from './ui/uiController.js';
import { SoundManager } from './audio/soundManager.js';
import { TTSManager } from './audio/ttsManager.js';
import { BattleshipAI } from './ai/battleshipAI.js';
import { getPlayerProfile, recordMatchResult } from './ai/playerProfile.js';
import { getOrCreateHwidHash } from './storage/hwid.js';
import { downloadTxtFile, saveMatchTxt } from './storage/txtStorage.js';
import { addScoreboardEntry, loadScoreboard } from './storage/scoreboard.js';
import { parseSafeTxtPayload } from './security/sanitizer.js';
import { P2PManager } from './multiplayer/p2pManager.js';
import { registerAgentLayer } from './agent/webmcp.js';

const engine = new BattleshipEngine();
const gameState = createInitialGameState();
const sound = new SoundManager();
const ui = new UIController({
  statusBadge: document.getElementById('status-badge'),
  subtitleBox: document.getElementById('subtitle-box'),
  combatLog: document.getElementById('combat-log'),
  shipSelector: document.getElementById('ship-selector'),
  hwidDisplay: document.getElementById('hwid-display'),
  statsDisplay: document.getElementById('stats-display'),
  scoreboardList: document.getElementById('scoreboard-list'),
});
const tts = new TTSManager((text) => ui.setSubtitle(text));

const sceneManager = new SceneManager(document.getElementById('scene-container'));
const animator = new ShipAnimator(sceneManager);
const ai = new BattleshipAI(1);

let hwidHash = '';
let placementOrientation = 'H';
let isAnimatingTurn = false;

const allyRadar = new Radar2D(document.getElementById('ally-radar'), {
  mode: 'ally',
  onCellActivate: (coord) => handleAllyCellClick(coord),
  onCursorMove: (coord, desc) => {
    if (gameState.ttsAutoRead) tts.speak(`Radar aliado ${coord}, ${desc}`, gameState.selectedShipId);
  },
});

const enemyRadar = new Radar2D(document.getElementById('enemy-radar'), {
  mode: 'enemy',
  onCellActivate: (coord) => handleAttack(coord),
  onCursorMove: (coord, desc) => {
    if (gameState.ttsAutoRead) tts.speak(`Alvo ${coord}, ${desc}`, gameState.selectedShipId);
  },
});

const p2p = new P2PManager({
  onReady: (id) => {
    gameState.p2p.roomId = id;
    const url = `${window.location.origin}${window.location.pathname}?sala=${id}`;
    const box = document.getElementById('p2p-link-box');
    if (box) box.textContent = `Convite P2P: ${url}`;
  },
  onConnected: () => {
    gameState.p2p.connected = true;
    ui.setStatus('Oponente P2P conectado!');
    ui.appendLog('Conexão P2P estabelecida.');
  },
  onCommit: () => {
    ui.appendLog('Compromisso SHA-256 do oponente recebido.');
  },
  onError: (msg) => ui.appendLog(`P2P: ${msg}`),
});

function sync3DFleets() {
  while (sceneManager.shipsGroup.children.length > 0) {
    sceneManager.shipsGroup.remove(sceneManager.shipsGroup.children[0]);
  }
  sceneManager.shipMeshes.clear();

  const placeSide = (side, reveal) => {
    for (const ship of engine.sides[side].ships) {
      if (!reveal && !ship.sunk) continue;
      const mesh = buildProceduralShip(ship.id, side, ship.size);
      const first = sceneManager.coordToWorld(side, ship.cells[0]);
      const last = sceneManager.coordToWorld(side, ship.cells[ship.cells.length - 1]);
      mesh.position.set((first.x + last.x) / 2, 0.2, (first.z + last.z) / 2);
      if (ship.orientation === 'V') {
        mesh.rotation.y = Math.PI / 2;
      }
      mesh.userData.sunk = ship.sunk;
      if (ship.sunk) mesh.position.y = -1.4;
      sceneManager.shipsGroup.add(mesh);
      sceneManager.shipMeshes.set(`${side}:${ship.id}`, mesh);
    }
  };

  placeSide('player', true);
  placeSide('enemy', false);
}

function refreshAllViews() {
  allyRadar.setMatrix(engine.getBoardMatrix('player', true));
  enemyRadar.setMatrix(engine.getBoardMatrix('enemy', engine.phase === 'gameover'));
  const afloat = engine.phase === 'setup' ? FLEET_CONFIG : engine.getAfloatShips('player');
  ui.renderShipSelector(afloat, gameState.selectedShipId, (id) => {
    gameState.selectedShipId = id;
    refreshAllViews();
  });
  ui.updateStats(gameState.stats, hwidHash);
  ui.renderScoreboard(loadScoreboard());
  sync3DFleets();
}

function handleAllyCellClick(coord) {
  if (engine.phase !== 'setup') return;
  const res = engine.placeShip('player', gameState.selectedShipId, coord, placementOrientation);
  if (!res.ok) {
    ui.setStatus(res.reason);
    tts.speak(res.reason, gameState.selectedShipId);
    return;
  }
  sound.playSonarPing();
  const nextUnplaced = FLEET_CONFIG.find(
    (cfg) => !engine.sides.player.ships.some((s) => s.id === cfg.id)
  );
  if (nextUnplaced) gameState.selectedShipId = nextUnplaced.id;
  refreshAllViews();
  ui.setStatus(engine.isFleetReady('player') ? 'Frota pronta! Clique em Iniciar Batalha.' : 'Posicione o próximo navio.');
}

async function handleAttack(coord, shipIdOverride = null) {
  if (engine.phase !== 'playing' || engine.turn !== 'player' || isAnimatingTurn) return;
  isAnimatingTurn = true;
  sound.startAmbientMusic();

  const ev = engine.fire('player', coord, shipIdOverride || gameState.selectedShipId);
  if (!ev.valid) {
    ui.setStatus(ev.reason);
    isAnimatingTurn = false;
    return;
  }

  gameState.stats.shotsFired += 1;
  if (ev.hit) gameState.stats.hits += 1;
  if (ev.sunk) gameState.stats.shipsSunk += 1;

  sound.playWeaponFire(ev.attackerShip?.weapon);
  tts.speak(
    `${ev.attackerShip?.name || 'Frota'} disparando contra ${ev.coord}.`,
    ev.attackerShip?.id || 'cruiser'
  );

  await animator.playAttack(ev, {
    cinematicEnabled: gameState.cinematicEnabled,
    onImpact: () => sound.playImpact(ev.hit),
  });

  if (ev.sunk) {
    ui.appendLog(`Você afundou ${ev.sunkShip.name} em ${ev.coord}!`);
    tts.speak(`Alvo confirmado! ${ev.sunkShip.name} inimigo afundado!`, ev.attackerShip?.id);
  } else {
    ui.appendLog(`Tiro em ${ev.coord}: ${ev.hit ? 'ACERTO' : 'ÁGUA'}.`);
  }

  refreshAllViews();

  if (ev.gameOver) {
    finishMatch(true);
    isAnimatingTurn = false;
    return;
  }

  if (gameState.mode === 'ai' && engine.turn === 'enemy') {
    await executeAITurn();
  }
  isAnimatingTurn = false;
}

async function executeAITurn() {
  const target = ai.chooseTarget(engine);
  const ev = engine.fire('enemy', target);
  if (!ev.valid) return;

  sound.playWeaponFire(ev.attackerShip?.weapon);
  await animator.playAttack(ev, {
    cinematicEnabled: gameState.cinematicEnabled,
    onImpact: () => sound.playImpact(ev.hit),
  });

  ui.appendLog(`Inimigo atirou em ${ev.coord}: ${ev.hit ? 'ACERTO' : 'ÁGUA'}.`);
  if (ev.sunk) {
    tts.speak(`Alerta! Nosso ${ev.sunkShip.name} foi afundado!`, 'carrier');
  }

  refreshAllViews();
  if (ev.gameOver) {
    finishMatch(false);
  } else {
    ui.setStatus('Seu turno: selecione um alvo no Radar de Ataque.');
  }
}

function finishMatch(playerWon) {
  ui.setStatus(playerWon ? 'VITÓRIA! Frota inimiga destruída!' : 'DERROTA! Nossa frota foi afundada.');
  tts.speak(
    playerWon ? 'Vitória total! Toda a frota inimiga foi neutralizada.' : 'Derrota. Reagrupe a esquadra.',
    'carrier'
  );
  if (hwidHash) {
    const updated = recordMatchResult(hwidHash, playerWon);
    ai.setLevel(updated.aiLevel);
    addScoreboardEntry(hwidHash, {
      player: 'Comandante',
      won: playerWon,
      shots: gameState.stats.shotsFired,
      biome: gameState.biome,
    });
    saveMatchTxt(hwidHash, serializeGameSnapshot(engine, gameState, hwidHash));
  }
  refreshAllViews();
}

function startNewGame({ mode = 'ai', biome = gameState.biome, seed = null } = {}) {
  engine.reset();
  gameState.mode = mode;
  gameState.biome = biome;
  if (typeof seed === 'number') gameState.seed = seed;
  gameState.stats = { shotsFired: 0, hits: 0, shipsSunk: 0 };
  gameState.selectedShipId = 'carrier';
  sceneManager.applyBiome(gameState.biome, gameState.seed);
  ui.clearLog();
  ui.setStatus('Posicione sua frota ou clique em Aleatório.');
  refreshAllViews();
}

function bindUI() {
  const biomeSel = document.getElementById('biome-select');
  for (const b of BIOMES) {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = b.label;
    biomeSel.appendChild(opt);
  }
  biomeSel.value = gameState.biome;
  biomeSel.addEventListener('change', () => {
    gameState.biome = biomeSel.value;
    sceneManager.applyBiome(gameState.biome, gameState.seed);
  });

  const cbSel = document.getElementById('colorblind-select');
  for (const m of COLORBLIND_MODES) {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label;
    cbSel.appendChild(opt);
  }
  cbSel.addEventListener('change', () => {
    gameState.colorblindMode = cbSel.value;
    allyRadar.setPalette(gameState.colorblindMode);
    enemyRadar.setPalette(gameState.colorblindMode);
  });

  document.getElementById('light-mode-toggle').addEventListener('change', (ev) => {
    gameState.lightMode = ev.target.checked;
    sceneManager.setLightMode(gameState.lightMode);
    allyRadar.setLightMode(gameState.lightMode);
    enemyRadar.setLightMode(gameState.lightMode);
  });

  document.getElementById('cinematic-toggle').addEventListener('change', (ev) => {
    gameState.cinematicEnabled = ev.target.checked;
  });

  document.getElementById('tts-toggle').addEventListener('change', (ev) => {
    gameState.ttsAutoRead = ev.target.checked;
    tts.setVoiceMuted(!ev.target.checked);
  });

  document.getElementById('vol-music').addEventListener('input', (ev) => sound.setMusicVolume(ev.target.value));
  document.getElementById('mute-music-btn').addEventListener('click', (ev) => {
    sound.setMusicMuted(!sound.musicMuted);
    ev.target.textContent = sound.musicMuted ? 'Música (Mudo)' : 'Música';
  });

  document.getElementById('vol-sfx').addEventListener('input', (ev) => sound.setSfxVolume(ev.target.value));
  document.getElementById('mute-sfx-btn').addEventListener('click', (ev) => {
    sound.setSfxMuted(!sound.sfxMuted);
    ev.target.textContent = sound.sfxMuted ? 'Efeitos (Mudo)' : 'Efeitos';
  });

  document.getElementById('vol-voice').addEventListener('input', (ev) => tts.setVoiceVolume(ev.target.value));
  document.getElementById('mute-voice-btn').addEventListener('click', (ev) => {
    tts.setVoiceMuted(!tts.voiceMuted);
    ev.target.textContent = tts.voiceMuted ? 'Vozes (Mudo)' : 'Vozes';
  });

  const rotateBtn = document.getElementById('rotate-btn');
  const toggleOrientation = () => {
    placementOrientation = placementOrientation === 'H' ? 'V' : 'H';
    rotateBtn.textContent = `Orientação: ${placementOrientation === 'H' ? 'Horizontal' : 'Vertical'} (R)`;
  };
  rotateBtn.addEventListener('click', toggleOrientation);
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'r' || ev.key === 'R') toggleOrientation();
  });

  document.getElementById('random-btn').addEventListener('click', () => {
    if (engine.phase !== 'setup') return;
    engine.randomizeFleet('player');
    sound.playSonarPing();
    refreshAllViews();
    ui.setStatus('Frota posicionada! Clique em Iniciar Batalha.');
  });

  document.getElementById('start-btn').addEventListener('click', () => {
    if (engine.phase !== 'setup') return;
    if (!engine.isFleetReady('player')) {
      engine.randomizeFleet('player');
    }
    engine.randomizeFleet('enemy');
    const res = engine.startBattle();
    if (res.ok) {
      sound.startAmbientMusic();
      ui.setStatus('Batalha iniciada! Ataque no Radar Inimigo.');
      tts.speak('Batalha iniciada! Selecione as coordenadas de ataque.', 'carrier');
      refreshAllViews();
    }
  });

  document.getElementById('new-game-btn').addEventListener('click', () => startNewGame());

  document.getElementById('p2p-host-btn').addEventListener('click', () => {
    gameState.mode = 'p2p';
    p2p.init();
    ui.setStatus('Gerando sala P2P...');
  });

  document.getElementById('export-txt-btn').addEventListener('click', () => {
    const txt = saveMatchTxt(hwidHash || 'local', serializeGameSnapshot(engine, gameState, hwidHash));
    downloadTxtFile('mbattleship-save.txt', txt);
  });

  document.getElementById('import-txt-input').addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const snapshot = parseSafeTxtPayload(text);
      restoreGameSnapshot(engine, gameState, snapshot);
      sceneManager.applyBiome(gameState.biome, gameState.seed);
      refreshAllViews();
      ui.setStatus('Partida restaurada do arquivo .TXT!');
    } catch (err) {
      ui.setStatus(err.message || 'Falha ao importar arquivo .TXT.');
    }
  });
}

async function bootstrap() {
  hwidHash = await getOrCreateHwidHash();
  const profile = getPlayerProfile(hwidHash);
  ai.setLevel(profile.aiLevel);

  const params = new URLSearchParams(window.location.search);
  const room = params.get('sala');
  if (room) {
    gameState.mode = 'p2p';
    p2p.init(room);
  }

  bindUI();
  enemyRadar.startSweepLoop();
  refreshAllViews();

  registerAgentLayer({
    engine,
    gameState,
    fireAt: (coord, shipId) => handleAttack(coord, shipId),
    startNewGame,
    getScoreboard: () => loadScoreboard(),
    exportTxt: () => saveMatchTxt(hwidHash, serializeGameSnapshot(engine, gameState, hwidHash)),
  });
}

bootstrap();

export { coordToRowCol };
