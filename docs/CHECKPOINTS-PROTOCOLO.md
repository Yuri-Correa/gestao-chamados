# Protocolo de checkpoints — Gestão de Chamados

## Regra de Git

| Ação | Aprovação? | Quando |
|------|------------|--------|
| **Commit** | **Não** | **Obrigatório** ao concluir cada checkpoint (CP-NNN). O agente commita localmente **sem pedir permissão**. |
| **Push** | **Sim** | **Somente** quando **ambos** forem verdadeiros (ver abaixo). |

O agente **nunca** executa `git push` por iniciativa própria.
O agente **deve** executar `git commit` ao fechar cada checkpoint — commits **não** exigem aprovação; apenas pushes.

### Condições para push

1. **Aprovação explícita** do responsável pelo repositório  
2. **Cobertura ≥ 90%** (piso) das **linhas passíveis** — medida por `.\scripts\check-coverage.ps1` (exit 0 obrigatório)

**Meta de cobertura:** **100%** das linhas passíveis quando viável. O piso de 90% **não é teto** — após atingir o mínimo, continuar expandindo testes.

Handoff pós-revisão Vision: correções voltam ao **Scotty** (backend/testes) ou **Shuri** (UI); Vision só corrige ajustes triviais. Ver `docs/APRENDIZADO.md` e `.cursor/rules/agentes-pipeline.mdc`.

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
4. **Commit local** com mensagem `*(cp-NNN):*` — **sem aguardar aprovação**  
5. Informar hash, resumo e **% cobertura atual** (`.\scripts\check-coverage.ps1`)  
6. Push **somente** após aprovação explícita, cobertura ≥ 90% (piso) e meta 100% perseguida quando possível

## Handoff Vision → Scotty/Shuri

Revisão **não** implementa fixes complexos. Devolver ao agente responsável com severidade, arquivos e teste sugerido. Registrar em `docs/APRENDIZADO.md`.

## Push (apenas quando aprovado e cobertura OK)

```powershell
.\scripts\check-coverage.ps1   # deve exit 0
git push -u origin HEAD        # só após OK + aprovação
```
