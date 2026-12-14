# Arquitetura do MBattleship 3D

O projeto separa a interface tática 2D da visualização 3D em módulos independentes:

- `src/core/battleshipEngine.js`: valida regras 10x10, posicionamento, turnos e vitória.
- `src/ui/radar2D.js`: renderiza os dois radares 2D com símbolos geométricos, daltonismo e teclado.
- `src/rendering/`: gerencia a cena `Three.js`, oceano animado e 5 biomas procedurais (`mulberry32`).
- `src/ships/`: constrói os 5 navios, projéteis por arma e câmera cinemática com `GSAP`.
- `src/audio/`: sintetiza efeitos via Web Audio API e narra eventos em `pt-BR` via `speechSynthesis`.
- `src/agent/`: expõe ferramentas WebMCP em `window.__MBATTLESHIP_AGENT__` e `navigator.modelContext`.
