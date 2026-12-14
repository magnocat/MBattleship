# MBattleship 3D

Jogo de Batalha Naval 3D animado no navegador com radar tático 2D, oceano realista em shader `Water`, ciclo solar/clima em tempo real, IA adaptativa, multiplayer P2P e suporte a WebMCP.

## Características Principais

- **Cenário 3D Realista:** Oceano animado com shader `Water`, reflexos solares, `OrbitControls` (mouse + botões de câmera), grid tático 3D transparente e entrada animada da frota (submarino emerge da água; navios de superfície manobram até a posição).
- **Ciclo Solar e Previsão do Tempo:** Acompanha a data/hora local do jogador (amanhecer, dia, entardecer, noite) e integra previsão do tempo gratuita via Open-Meteo (chuva, neve, raios, nevoeiro).
- **Radares 2D (Azul / Vermelho):** Radar Aliado em Azul e Radar de Ataque em Vermelho, com ícones SVG dos navios, pré-visualização de posicionamento, rotação por botão direito ou tecla `R`, 5 modos de daltonismo e Modo Leve.
- **Armas e Câmera Cinemática (`GSAP`):** Mísseis com ogiva e aletas, torpedos, artilharia balística e caças, além de fogos de artifício e placar de capitães na vitória.
- **Áudio e Vozes (`pt-BR`):** Suporte a trilhas `.mp3` em `public/audio/music/` (ver [docs/MUSIC_PROMPTS.md](docs/MUSIC_PROMPTS.md)), efeitos Web Audio e narração TTS desativada por padrão (salva no perfil).
- **Multiplayer P2P (`PeerJS`):** Convite por URL (`?sala=<peerId>`) com nome dos comandantes no topo e validação SHA-256 commit-reveal.
- **Modo ADMIN e Segurança:** Autenticação SHA-256 via `VITE_ADMIN_PASS_HASH` (ver [docs/SECURITY.md](docs/SECURITY.md)).
- **Assets 3D & Blender:** Guia de fontes CC0 gratuitas e exportação `.glb` em [docs/ASSETS_3D.md](docs/ASSETS_3D.md).

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run security
npm test
npm run build
```
