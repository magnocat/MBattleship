# Segurança e Modo ADMIN

- Proibido usar `innerHTML`, `eval()`, `new Function()` ou `document.write()`.
- Toda entrada de texto e arquivo `.txt` passa por `src/security/sanitizer.js`.
- O analisador `parseSafeTxtPayload` bloqueia recursivamente `__proto__`, `constructor` e `prototype`.
- O script `scripts/security-check.mjs` valida os arquivos antes de cada build.

## Como configurar a senha do Modo ADMIN

1. Gere o hash SHA-256 da sua senha no terminal:
   ```bash
   node -e "console.log(require('crypto').createHash('sha256').update('SUA_SENHA_FORTE').digest('hex'))"
   ```
2. **Para uso local:** copie `.env.example` para `.env.local` e preencha `VITE_ADMIN_PASS_HASH=<seu_hash>`.
3. **Para o GitHub Pages:** acesse **Settings → Secrets and variables → Actions → New repository secret**, crie `VITE_ADMIN_PASS_HASH` com o hash gerado e rode o workflow `Deploy - GitHub Pages`.
4. Na interface do jogo, clique no botão **ADMIN** no canto superior direito e informe a senha correspondente.
