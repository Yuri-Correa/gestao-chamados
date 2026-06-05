# Cobertura de testes

## Meta para push

| | |
|---|---|
| **Piso (obrigatório)** | ≥ **90%** linhas passíveis — `.\scripts\check-coverage.ps1` exit 0 |
| **Meta (sempre perseguir)** | **100%** quando viável — o piso não é teto |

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
