# Multiplayer P2P e Commit-Reveal

O modo 1 vs 1 (`src/multiplayer/p2pManager.js`) utiliza `PeerJS` (WebRTC) sem servidor central:

1. O anfitrião gera um link de convite com `?sala=<peerId>`.
2. No início da partida, cada navegador gera um `salt` aleatório e envia o hash SHA-256 da posição da frota ao oponente.
3. Ao fim da partida, os jogadores revelam o posicionamento e o `salt` para comprovar que nenhum navio foi movido.
