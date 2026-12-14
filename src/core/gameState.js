/**
 * Estado global da partida, configurações de acessibilidade, áudio e serialização.
 */

export const BIOMES = [
  { id: 'realtime', label: 'Tempo Real (Sol + Clima)' },
  { id: 'calm_sea', label: 'Mar Calmo (Dia)' },
  { id: 'night_storm', label: 'Tempestade Noturna' },
  { id: 'arctic', label: 'Ártico' },
  { id: 'tropical_archipelago', label: 'Arquipélago Tropical' },
  { id: 'industrial_port', label: 'Porto Industrial' },
  { id: 'space', label: 'Modo Espacial (Spaceships)' },
];

export const COLORBLIND_MODES = [
  { id: 'default', label: 'Padrão (Azul / Vermelho)' },
  { id: 'protanopia', label: 'Protanopia' },
  { id: 'deuteranopia', label: 'Deuteranopia' },
  { id: 'tritanopia', label: 'Tritanopia' },
  { id: 'high_contrast', label: 'Alto Contraste' },
];

export function createInitialGameState(seed = Math.floor(Math.random() * 1_000_000)) {
  return {
    mode: 'ai', // 'ai' | 'p2p'
    captainName: 'Comandante',
    remoteCaptainName: '',
    biome: 'realtime',
    seed,
    selectedShipId: 'carrier',
    colorblindMode: 'default',
    lightMode: false,
    gridVisible: true,
    ttsAutoRead: false,
    cinematicEnabled: true,
    weather: {
      condition: 'clear',
      label: 'Céu Limpo',
      temperature: 22,
    },
    audio: {
      musicVolume: 0.35,
      sfxVolume: 0.75,
      voiceVolume: 0.85,
      musicMuted: false,
      sfxMuted: false,
      voiceMuted: true,
    },
    p2p: {
      roomId: '',
      isHost: false,
      connected: false,
      localCommitHash: '',
      remoteCommitHash: '',
      localSalt: '',
      verified: null,
    },
    stats: {
      shotsFired: 0,
      hits: 0,
      shipsSunk: 0,
    },
  };
}

export function serializeGameSnapshot(engine, gameState, hwidHash) {
  return {
    version: '2.1.0',
    hwidHash,
    savedAt: new Date().toISOString(),
    gameState: {
      mode: gameState.mode,
      captainName: gameState.captainName,
      biome: gameState.biome,
      seed: gameState.seed,
      selectedShipId: gameState.selectedShipId,
      colorblindMode: gameState.colorblindMode,
      lightMode: gameState.lightMode,
      ttsAutoRead: gameState.ttsAutoRead,
      stats: { ...gameState.stats },
    },
    engine: engine.serialize(),
  };
}

export function restoreGameSnapshot(engine, gameState, snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.engine) {
    throw new Error('Snapshot da partida inválido.');
  }
  engine.restore(snapshot.engine);
  if (snapshot.gameState) {
    const gs = snapshot.gameState;
    if (gs.mode) gameState.mode = gs.mode;
    if (gs.captainName) gameState.captainName = gs.captainName;
    if (gs.biome) gameState.biome = gs.biome;
    if (typeof gs.seed === 'number') gameState.seed = gs.seed;
    if (gs.selectedShipId) gameState.selectedShipId = gs.selectedShipId;
    if (gs.colorblindMode) gameState.colorblindMode = gs.colorblindMode;
    if (typeof gs.lightMode === 'boolean') gameState.lightMode = gs.lightMode;
    if (typeof gs.ttsAutoRead === 'boolean') gameState.ttsAutoRead = gs.ttsAutoRead;
    if (gs.stats) gameState.stats = { ...gameState.stats, ...gs.stats };
  }
}
