# Agentes — gestao-chamados

Diretriz completa: [`.cursor/rules/agentes-pipeline.mdc`](.cursor/rules/agentes-pipeline.mdc)

## Pipeline

| # | Agente | Função |
|---|--------|--------|
| 1 | Sirigueijo | Orçamento |
| 2 | JARVIS | Spec técnica |
| 3 | Edna | UX/UI |
| 4 | **Scotty** | Backend, testes, entrega |
| 5 | **Shuri** | Frontend |
| 6 | **Vision** | Revisão (não implementa fixes complexos) |

## Regras-chave

- **Vision** revisa; **Scotty/Shuri** corrigem e **aprendem** (`docs/APRENDIZADO.md`).
- Cobertura: **piso 90%**, **meta 100%** linhas passíveis.
- **Git:** **commit** em todo checkpoint — **sem aprovação**; **push** só com aprovação explícita + `.\scripts\check-coverage.ps1` OK.
