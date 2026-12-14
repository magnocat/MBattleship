# Assets 3D Gratuitos (CC0) e Escolha de Formato

## Qual formato baixar: GLB, OBJ ou FBX?

- **Use sempre `.glb` (glTF Binary).**
- **Por quê:** O `.glb` é o padrão oficial da web para `Three.js`. Ele empacota geometria, materiais PBR e texturas em um único arquivo binário compacto e carrega nativamente via `GLTFLoader`.
- **Evite `.obj`:** Exige arquivo `.mtl` separado e texturas soltas, aumentando falhas de carregamento.
- **Evite `.fbx`:** É um formato proprietário antigo, mais pesado e que exige parser complexo no navegador.

## Fontes Gratuitas e Open-Source (CC0 / MIT)

1. **Kenney — Watercraft Pack (CC0):** https://kenney.nl/assets/watercraft-pack (já vem em `.glb` leve).
2. **Poly Pizza (CC0):** https://poly.pizza (permite baixar diretamente em `.glb` — pesquise `battleship`, `aircraft carrier`, `submarine`, `spaceship`, `missile`).
3. **Quaternius (CC0):** https://quaternius.com (pacotes sci-fi e navais em `.glb`).
4. **Sketchfab (Filtro CC0 / Downloadable):** https://sketchfab.com/search?features=downloadable&licenses=7c23a1ba438d4306920229812e788dd6&q=warship&type=models (escolha sempre **Download glTF / GLB**).

## Onde salvar os arquivos `.glb`

Salve em `public/models/` com os nomes:
- Naval: `carrier.glb`, `battleship.glb`, `cruiser.glb`, `submarine.glb`, `destroyer.glb`, `missile.glb`
- Espacial: `space_carrier.glb`, `space_battleship.glb`, `space_cruiser.glb`, `space_submarine.glb`, `space_destroyer.glb`

Para gerar seus próprios modelos usando o Blender local (Node01), veja os prompts em [BLENDER_PROMPTS.md](BLENDER_PROMPTS.md).
