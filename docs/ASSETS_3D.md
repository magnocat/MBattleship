# Assets 3D Gratuitos (CC0) e Pipeline Blender (Node01)

## Fontes Gratuitas e Open-Source (CC0 / MIT)

1. **Kenney — Watercraft Pack (CC0):** https://kenney.nl/assets/watercraft-pack (navios, barcos e botes leves em `.glb`/`.fbx`).
2. **Poly Pizza (CC0):** https://poly.pizza (pesquise por `battleship`, `aircraft carrier`, `submarine`, `missile`, `fighter jet`).
3. **Quaternius (CC0):** https://quaternius.com (pacotes low-poly estilizados prontos para WebGL).
4. **Sketchfab (Filtro CC0 / Downloadable):** https://sketchfab.com/search?features=downloadable&licenses=7c23a1ba438d4306920229812e788dd6&q=warship&type=models

## Como usar modelos do Blender (Node01)

No projeto **KRABS**, o Blender local é integrado via `mcp-for-blender` (`uvx blender-mcp`).
Para usar modelos próprios criados no Blender do Node01 no **MBattleship 3D**:

1. Exporte cada malha no Blender em formato **glTF Binary (`.glb`)** com escala `1.0` e eixo `+Y` para cima.
2. Salve os arquivos em `public/models/` com os nomes:
   - `carrier.glb`
   - `battleship.glb`
   - `cruiser.glb`
   - `submarine.glb`
   - `destroyer.glb`
   - `missile.glb`
3. Faça `git add public/models/ && git commit && git push`.
