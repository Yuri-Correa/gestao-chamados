# Protocolo de checkpoints — Gestão de Chamados

## Regra de Git

| Ação | Quando |
|------|--------|
| **Commit** | **Obrigatório** ao concluir cada checkpoint (CP-NNN) |
| **Push** | **Somente** quando **ambos** forem verdadeiros (ver abaixo) |

O agente **nunca** executa `git push` por iniciativa própria.

### Condições para push

1. **Aprovação explícita** do responsável pelo repositório  
2. **Cobertura ≥ 90%** das **linhas passíveis** (escopo elegível de teste), medida por:

```powershell
.\scripts\check-coverage.ps1
```

O script executa `dotnet test` com `coverage.runsettings`, lê o `line-rate` do escopo elegível e **falha (exit 1)** se estiver abaixo de 90%.

## Escopo elegível de cobertura

Definido em `coverage.runsettings`:

| Incluído | Excluído |
|----------|----------|
| `GestaoChamados.Domain` | `GestaoChamados.Api` (controllers → testes de integração) |
| `GestaoChamados.Infrastructure` (serviços) | `Infrastructure.Seed` |
| | `Migrations/` |

Ou seja: **linhas passíveis** = código de domínio e serviços testáveis unitariamente, não boilerplate de API/seed/migration.

## Formato do commit

```
tipo(cp-NNN): descrição curta em português
```

Tipos comuns: `feat`, `fix`, `test`, `chore`, `docs`.

## Fluxo por checkpoint

1. Implementar escopo do CP  
2. Validar (`dotnet test`, `npm run build` quando aplicável)  
3. Atualizar `docs/CHECKPOINTS.md`  
4. **Commit local** com mensagem `*(cp-NNN):*`  
5. Informar hash, resumo e **% cobertura atual** (`.\scripts\check-coverage.ps1`)  
6. Push **somente** após aprovação **e** cobertura ≥ 90%

## Push (apenas quando aprovado e cobertura OK)

```powershell
.\scripts\check-coverage.ps1   # deve exit 0
git push -u origin HEAD        # só após OK + aprovação
```
