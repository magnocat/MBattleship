/**
 * Camada Agent-Ready e WebMCP para interação estruturada por agentes de IA.
 * Registra ferramentas em navigator.modelContext e window.__MBATTLESHIP_AGENT__.
 */

export function registerAgentLayer({ engine, gameState, fireAt, startNewGame, getScoreboard, exportTxt }) {
  const api = {
    version: '1.0.0',
    standard: 'WebMCP + MBattleship Agent Layer',

    get_game_state() {
      return {
        phase: engine.phase,
        turn: engine.turn,
        winner: engine.winner,
        mode: gameState.mode,
        biome: gameState.biome,
        seed: gameState.seed,
        selectedShipId: gameState.selectedShipId,
        stats: { ...gameState.stats },
        allyAfloat: engine.getAfloatShips('player').map((s) => s.id),
        enemyAfloatCount: engine.getAfloatShips('enemy').length,
        moveCount: engine.moveHistory.length,
      };
    },

    async fire_shot({ coord, shipId = null }) {
      const result = await fireAt(coord, shipId);
      return result;
    },

    start_new_game({ mode = 'ai', biome = 'calm_sea', seed = null } = {}) {
      startNewGame({ mode, biome, seed });
      return {
        ok: true,
        phase: engine.phase,
        biome: gameState.biome,
        seed: gameState.seed,
      };
    },

    get_scoreboard() {
      return { entries: getScoreboard() };
    },

    export_save_txt() {
      return { txt: exportTxt() };
    },
  };

  if (typeof window !== 'undefined') {
    window.__MBATTLESHIP_AGENT__ = api;

    if (navigator.modelContext && typeof navigator.modelContext.registerTool === 'function') {
      const tools = [
        {
          name: 'get_game_state',
          description: 'Retorna o estado atual da partida de Batalha Naval 3D (fase, turno, bioma e frotas).',
          inputSchema: { type: 'object', properties: {} },
          execute: async () => api.get_game_state(),
        },
        {
          name: 'fire_shot',
          description: 'Dispara contra uma coordenada inimiga de A1 até J10 usando opcionalmente um navio aliado.',
          inputSchema: {
            type: 'object',
            properties: {
              coord: { type: 'string' },
              shipId: { type: 'string' },
            },
            required: ['coord'],
          },
          execute: async (args) => api.fire_shot(args),
        },
        {
          name: 'start_new_game',
          description: 'Inicia nova partida com modo, bioma marítimo e semente procedural.',
          inputSchema: {
            type: 'object',
            properties: {
              mode: { type: 'string', enum: ['ai', 'p2p'] },
              biome: { type: 'string' },
              seed: { type: 'number' },
            },
          },
          execute: async (args) => api.start_new_game(args),
        },
        {
          name: 'get_scoreboard',
          description: 'Lista o placar local salvo em texto puro.',
          inputSchema: { type: 'object', properties: {} },
          execute: async () => api.get_scoreboard(),
        },
      ];

      for (const tool of tools) {
        try {
          navigator.modelContext.registerTool(tool);
        } catch {
          // Ignora ferramenta já registrada
        }
      }
    }
  }

  return api;
}
