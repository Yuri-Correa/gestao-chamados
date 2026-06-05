# Cobertura de testes

## Escopo elegível

- **Incluído:** `GestaoChamados.Domain`, `GestaoChamados.Infrastructure` (serviços, reports)
- **Excluído:** `GestaoChamados.Api` (controllers cobertos por integração), seed demo, migrations

## Executar

```powershell
.\scripts\run-coverage.ps1
```

## Meta

≥ **90%** de cobertura de linha no **Domain** e serviços testados (`AuthService`, `SlaService`, `UserAdminService`, `EmailService`, `TicketReportPdfGenerator`).

Integração cobre auth, chamados, usuários e feature gates via HTTP.
