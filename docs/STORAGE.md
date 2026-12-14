# Armazenamento em Texto Puro (.txt) e HWID

O jogo não utiliza bancos de dados SQL ou NoSQL:

- `src/storage/hwid.js`: gera um hash SHA-256 identificador do navegador/dispositivo.
- `src/storage/txtStorage.js`: grava partidas e perfis em formato texto puro (`PAYLOAD_JSON=...`) no `localStorage` e permite exportar/importar arquivos `.txt`.
- `src/storage/scoreboard.js`: mantém o placar local em texto puro.
