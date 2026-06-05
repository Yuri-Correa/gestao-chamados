# Protocolo de checkpoints — Gestão de Chamados

## Regra de Git

| Ação | Quando |
|------|--------|
| **Commit** | **Obrigatório** ao concluir cada checkpoint (CP-NNN) |
| **Push** | **Somente** com aprovação explícita do responsável pelo repositório |

O agente **nunca** executa `git push` por iniciativa própria.

## Formato do commit

```
tipo(cp-NNN): descrição curta em português
```

Tipos comuns: `feat`, `fix`, `test`, `chore`, `docs`.

Exemplos:

- `feat(cp-007): CRUD usuarios admin criar editar reativar`
- `chore(cp-011): logs console-only para demo portfolio`

## Fluxo por checkpoint

1. Implementar escopo do CP
2. Validar (`dotnet test`, `npm run build` quando aplicável)
3. Atualizar `docs/CHECKPOINTS.md` (histórico)
4. **Commit local** com mensagem `*(cp-NNN):*`
5. Informar hash e resumo ao responsável
6. **Aguardar aprovação** para push (se necessário)

## Push (apenas quando aprovado)

```bash
git push -u origin HEAD
```

O responsável confirma branch remota e momento do push.
