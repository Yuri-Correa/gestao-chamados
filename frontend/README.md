# Frontend — Gestão de Chamados

SPA React 18 + TypeScript + Vite.

Documentação completa: **[README.md](../README.md)** — seções [§3 Tutorial](../README.md#3-tutorial--rodar-do-zero), [§7 Desenvolvimento local](../README.md#7-desenvolvimento-local).

```powershell
cd frontend
npm install
npm run dev    # http://127.0.0.1:5173/
npm run build
npm test
```

Proxy dev: `/api` → `http://127.0.0.1:5000` (ver `vite.config.ts`).

## Personalização visual

1. **Cores e temas** — editar tokens CSS em `src/index.css` (`:root` claro e `[data-theme='dark']`). Refinamento de contraste (hierarquia page/surface/muted): `docs/UX-THEME-REFINE.md`.
2. **Tema do usuário** — alternância via botão na topbar (autenticado) ou canto superior direito no login; preferência em `localStorage` (`gc-theme`).
3. **Logo** — substituir ícone `GC` em `Layout.tsx` / `LoginPage.tsx` ou adicionar arquivos em `public/brand/`.
4. **Favicon** — trocar `public/favicon.svg`.
5. **Referência UX** — `docs/UX-THEME.md` e `docs/UX-LAYOUT.md`.
