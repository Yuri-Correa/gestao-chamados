# Cobertura de testes (demo)

## Escopo elegível

- **Incluído:** `GestaoChamados.Domain`, `GestaoChamados.Infrastructure` (serviços)
- **Excluído:** `GestaoChamados.Api` (controllers/integration via WebApplicationFactory), seed demo, migrations

## Executar

```powershell
.\scripts\run-coverage.ps1
```

Ou:

```bash
dotnet test --collect:"XPlat Code Coverage" --settings coverage.runsettings
```

## Meta demo

≥ **90%** de cobertura de linha no **Domain** (`DemoFeatureFlags`, enums) e serviços unitários testados (`AuthService`, `SlaService`).

Integração (`AuthIntegrationTests`, `TicketsIntegrationTests`) valida fluxos HTTP sem entrar na métrica de cobertura unitária.
