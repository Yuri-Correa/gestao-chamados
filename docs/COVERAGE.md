# Cobertura de testes

## Meta para push

≥ **90%** de cobertura de **linhas passíveis** (escopo elegível).

Verificação:

```powershell
.\scripts\check-coverage.ps1
```

Push bloqueado enquanto o script retornar exit code 1. Detalhes em [CHECKPOINTS-PROTOCOLO.md](./CHECKPOINTS-PROTOCOLO.md).

## Escopo elegível

- **Incluído:** `GestaoChamados.Domain`, `GestaoChamados.Infrastructure` (serviços, reports)
- **Excluído:** `GestaoChamados.Api`, seed demo, migrations

Configuração: `coverage.runsettings`.

## Executar (sem gate)

```powershell
.\scripts\run-coverage.ps1
```

Integração HTTP cobre controllers; unitários cobrem serviços e domínio.
