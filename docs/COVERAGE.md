# Cobertura de testes

## Backend

Executar: `.\scripts\check-coverage.ps1`

| Métrica | Valor |
|---------|-------|
| Linhas elegíveis | Domain + Infrastructure (exc. Seed/Migrations) |
| Piso | ≥ 90% |
| Meta | 100% quando viável |

Detalhes completos: [README §10](../README.md#10-testes-e-cobertura).

## Frontend

Executar:

```powershell
cd frontend
npm run test:coverage
```

| Métrica | Escopo |
|---------|--------|
| Incluído | `src/**/*.{ts,tsx}` |
| Excluído | `main.tsx`, tipos, `api/` |

Testes atuais: feature flags (`featureGates`) e layout responsivo (`Layout`).
