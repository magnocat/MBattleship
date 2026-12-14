# Multiplayer P2P, Revanche e Campeonato

## 1. Fluxo 1 vs 1 via PeerJS (WebRTC)

1. **Conexão:** O anfitrião clica em **Criar Sala P2P** (na aba `P2P & .TXT`) e envia o link `?sala=<peerId>` ao oponente.
2. **Identificação:** Ao conectar, os dois navegadores trocam o nome do comandante (`hello`) e exibem **Frota Azul vs Frota Vermelha** no topo.
3. **Montagem e Pronto (`ready`):** Cada jogador posiciona seus 5 navios e clica em **Iniciar Batalha**. O navegador gera o hash SHA-256 da frota (`salt` aleatório) e envia `{ type: 'ready', commitHash }`. O combate só começa quando **ambos** estiverem prontos.
4. **Turnos Alternados (`fire` / `fire_result`):**
   - O anfitrião inicia atacando (`SUA VEZ!`).
   - O disparo envia `{ type: 'fire', coord, shipId }`; o defensor resolve localmente contra sua frota e devolve `{ type: 'fire_result', hit, sunk, sunkShip, gameOver }`.
   - O placar de status indica em tempo real se é **SUA VEZ!** ou **TURNO DO OPONENTE**.
5. **Auditoria (`reveal`) e Revanche (`rematch_vote`):**
   - Ao fim da partida, ambos revelam posições e `salt` para validar o SHA-256.
   - Cada jogador vota **Jogar Novamente** ou **Fechar**; se ambos aceitarem, a partida reinicia na mesma sala.

## 2. Como funciona um Campeonato P2P (Sem Banco de Dados)

Para realizar um campeonato entre 4, 8 ou 16 capitães mantendo a arquitetura 100% estática:

1. **Chaveamento (Bracket) Eliminatório ou Suíço:** Um organizador (ou arquivo `.txt` compartilhado) define os confrontos da rodada (ex: `Chave A: Cap.1 vs Cap.2`, `Chave B: Cap.3 vs Cap.4`).
2. **Partidas Simultâneas em Salas P2P:** Cada dupla joga em sua própria sala `?sala=<peerId>` com validação commit-reveal SHA-256.
3. **Comprovante da Partida (`.txt`):** Ao término, o vencedor exporta o arquivo `mbattleship-save.txt` (que contém o histórico de lances, `HWID_HASH` e placar) para avançar à próxima fase até a final.
4. **Alternativa sem WebRTC (Redes com NAT Restrito):** Se um firewall bloquear o PeerJS público, o jogo pode usar um servidor TURN/STUN próprio via `VITE_STUN_SERVER` ou modo **Hotseat / Turnos por arquivo `.txt`**.
