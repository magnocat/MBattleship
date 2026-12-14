# Prompts para Gerar Assets 3D no Blender (`mcp-for-blender`)

Use estes prompts no chat local do Antigravity (Node01) que possui o servidor `mcp-for-blender` conectado ao Blender.

---

## Prompt 1 — Frota Naval Realista (`.glb`)
> Usando o `mcp-for-blender`, limpe a cena do Blender e modele 5 navios de guerra realistas em escala proporcional ao eixo X (1 unidade = 1 célula do tabuleiro, altura máxima ~1.2m, eixo +Y para cima, centro na origem):
> 1. `carrier.glb` (comprimento 5.2, pista de pouso angular, ilha de comando, radar e 3 caças estacionados).
> 2. `battleship.glb` (comprimento 4.2, casco blindado, 2 torres duplas de canhões na proa e popa, superestrutura e chaminé).
> 3. `cruiser.glb` (comprimento 3.1, casco esguio, lançador VLS, mastro de radar e heliporto na popa).
> 4. `submarine.glb` (comprimento 3.1, casco hidrodinâmico, torre de comando, lemes e periscópio).
> 5. `destroyer.glb` (comprimento 2.1, casco stealth angulado, canhão frontal e tubos de torpedo).
> Aplique materiais PBR metálicos/foscos leves (sem texturas pesadas, abaixo de 12.000 triângulos por navio) e exporte cada um separadamente em formato glTF Binary (`.glb`) para `public/models/` no projeto MBattleship.

---

## Prompt 2 — Míssil, Torpedo e Caça Realistas (`.glb`)
> Usando o `mcp-for-blender`, modele 3 projéteis realistas apontados para o eixo `-Z` (abaixo de 4.000 triângulos cada):
> 1. `missile.glb` (comprimento 1.2, ogiva cônica vermelha, fuselagem cilíndrica branca, 4 aletas delta traseiras e bocal de exaustão metálico).
> 2. `torpedo.glb` (comprimento 1.0, corpo metálico escuro, ogiva de cobre e hélice traseira).
> 3. `fighter.glb` (envergadura 1.4, caça naval supersônico com asas enflechadas, cabine em vidro azul e dupla turbina).
> Exporte em `.glb` para `public/models/`.

---

## Prompt 3 — Frota Espacial (Modo Espacial — `.glb`)
> Usando o `mcp-for-blender`, modele 5 naves espaciais (spaceships) em estilo sci-fi realista apontadas para o eixo `+X` com propulsores iônicos emissivos na traseira (abaixo de 12.000 triângulos cada):
> 1. `space_carrier.glb` (comprimento 5.2, nave-mãe com hangar central iluminado e asas laterais).
> 2. `space_battleship.glb` (comprimento 4.2, dreadnought pesado com torres de plasma).
> 3. `space_cruiser.glb` (comprimento 3.1, cruzador estelar com asas delta).
> 4. `space_submarine.glb` (comprimento 3.1, corveta furtiva stealth angular preta).
> 5. `space_destroyer.glb` (comprimento 2.1, interceptador rápido com dois motores).
> Exporte em `.glb` para `public/models/`.
