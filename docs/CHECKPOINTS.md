# CHECKPOINTS — Gestão de Chamados

**Projeto:** gestao-chamados · **Escopo:** Completo (demo) · **Agente:** Scotty

## Pipeline

| Agente | Status |
|--------|--------|
| Sirigueijo | ✅ |
| JARVIS | ⬜ (spec enxuta implícita) |
| Edna | ✅ (UI base) |
| Scotty | 🔄 Produção incremental |

## Estado atual

**Fase:** CP-005 — EF Migrations (PostgreSQL)

## Histórico

| CP | Data | Resumo |
|----|------|--------|
| CP-000 | 2026-06-05 | Scaffold monorepo, 9 usuários demo, feature flags, Docker |
| CP-001 | 2026-06-05 | Reset senha demo (log), CHECKPOINTS |
| CP-002 | 2026-06-05 | Chamados: criar, status (fechar/cancelar/reabrir), filtros UI/API |
| CP-003 | 2026-06-05 | Relatório com métricas demo, soft delete usuários, COMO-TESTAR |
| CP-004 | 2026-06-05 | Testes integração + unitários + COVERAGE.md |
| CP-005 | 2026-06-05 | EF Core Migrations InitialCreate, scripts add/update, MigrateAsync no seed |

## Próximo

| CP | Escopo sugerido |
|----|-----------------|
| CP-006 | E-mail SMTP configurável (MailKit) com fallback log |
| CP-007 | CRUD usuários admin (criar/editar) |
