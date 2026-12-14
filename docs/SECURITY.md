# Segurança

- Proibido usar `innerHTML`, `eval()`, `new Function()` ou `document.write()`.
- Toda entrada de texto e arquivo `.txt` passa por `src/security/sanitizer.js`.
- O analisador `parseSafeTxtPayload` bloqueia recursivamente `__proto__`, `constructor` e `prototype`.
- O acesso `ADMIN` (`src/security/adminAuth.js`) compara o hash SHA-256 contra `VITE_ADMIN_PASS_HASH`.
- O script `scripts/security-check.mjs` valida os arquivos antes de cada build.
