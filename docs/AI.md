# IA Adaptativa (BattleshipAI)

A inteligência artificial (`src/ai/battleshipAI.js`) opera em dois modos:

1. **Modo Caça (Hunt):**
   - Nível 1: seleção aleatória entre células não atacadas.
   - Nível 2: padrão de paridade (xadrez) para localizar navios rapidamente.
   - Nível 3: mapa de calor probabilístico calculado com base nos navios restantes.
2. **Modo Alvo (Target):**
   - Após acertar uma célula, prioriza os vizinhos ortogonais até afundar o navio.

A dificuldade evolui automaticamente conforme o histórico do jogador salvo em `src/ai/playerProfile.js`.
