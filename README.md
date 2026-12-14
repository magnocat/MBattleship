# MBattleship 3D

Jogo de Batalha Naval 3D animado no navegador com radar tático 2D, biomas procedurais, IA adaptativa, multiplayer P2P e suporte a WebMCP.

## Características Principais

- **Arquitetura Híbrida:** Cenário 3D em `Three.js` com ondas animadas e dois radares táticos 2D (`A1` até `J10`).
- **5 Biomas Marítimos Procedurais (`mulberry32`):** Mar Calmo, Tempestade Noturna, Ártico, Arquipélago Tropical e Porto Industrial.
- **Armas e Câmera Cinemática (`GSAP`):** Torpedos, mísseis, artilharia balística e ataque aéreo com câmera lenta ao afundar navios.
- **Áudio e Vozes (`pt-BR`):** Efeitos sonoros procedurais via Web Audio API, voz única por navio com legendas e controles independentes.
- **Acessibilidade:** 5 modos de daltonismo, símbolos geométricos distintos, navegação por teclado e Modo Leve.
- **Zero Banco de Dados:** Persistência em texto puro (`.txt` com `PAYLOAD_JSON=...`) e `localStorage` por HWID SHA-256.
- **Multiplayer P2P (`PeerJS`):** Convite direto por URL (`?sala=<peerId>`) com verificação criptográfica commit-reveal SHA-256.
- **Agent-Ready (`WebMCP`):** API exposta em `window.__MBATTLESHIP_AGENT__`, `navigator.modelContext`, `agent.html` e `llms.txt`.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run security
npm test
npm run build
```
