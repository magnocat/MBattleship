# Segurança e Modo ADMIN

- Proibido usar `innerHTML`, `eval()`, `new Function()` ou `document.write()`.
- Toda entrada de texto e arquivo `.txt` passa por `src/security/sanitizer.js`.
- O analisador `parseSafeTxtPayload` bloqueia recursivamente `__proto__`, `constructor` e `prototype`.
- O script `scripts/security-check.mjs` valida os arquivos antes de cada build.

## Como funciona a senha do Modo ADMIN?

A senha **não** é gerada na hora. O fluxo é o seguinte:

1. **Você escolhe** uma senha secreta sua (ex: `MinhaSenhaForte2026!`) e guarda apenas com você.
2. **Você gera o hash SHA-256** dessa senha no terminal:
   ```bash
   node -e "console.log(require('crypto').createHash('sha256').update('MinhaSenhaForte2026!').digest('hex'))"
   ```
3. **Você grava o hash** (e nunca a senha) no GitHub Secret `VITE_ADMIN_PASS_HASH` (ou em `.env.local` para testes locais) e executa o deploy.
4. **Na hora de entrar no jogo**, clique em **ADMIN** e digite **a sua senha original** (`MinhaSenhaForte2026!`). O navegador calcula o SHA-256 dela e compara com o hash salvo em `VITE_ADMIN_PASS_HASH`.

> Nota: Se você copiou o hash de exemplo que estava em `.env.example` (`8c6976e5...`), a senha correspondente de demonstração é `admin-mchess-2026` — recomendamos gerar o hash da sua própria senha pessoal.
