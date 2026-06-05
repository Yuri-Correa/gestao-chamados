# Registro de aprendizado (pós-revisão Vision)

Cada entrada documenta um defeito encontrado na revisão, a correção e a **regra** para não repetir.

Formato:

```
### YYYY-MM-DD — Título curto
- **Erro:** …
- **Causa:** …
- **Regra:** …
- **Teste:** …
```

---

<!-- Entradas adicionadas pelo Scotty/Shuri após handoff Vision -->

### 2026-06-05 — SLA: contrato API deve ser estável entre front e back
- **Erro:** Frontend enviava `{ priority, responseHours, resolutionHours }`, enquanto o backend aceitava apenas `{ priority, hours }` e retornava `204`, quebrando o fluxo de atualização da tela de SLA.
- **Causa:** Contratos duplicados para o mesmo domínio (`/api/v1/sla` e `/api/v1/settings/sla`) evoluíram sem compatibilização explícita.
- **Regra:** Endpoints consumidos pelo frontend devem aceitar payload compatível com a UI e devolver formato consistente para atualização imediata de estado (PUT idempotente + resposta JSON quando a tela depende do retorno).
- **Teste:** `Sla_settings_put_accepts_frontend_payload_and_returns_updated_list` valida PUT/GET em `/api/v1/settings/sla` com payload do frontend.

### 2026-06-05 — SLA UI: um campo quando o domínio tem um valor
- **Erro:** Tela SLA exibia colunas separadas (resposta/resolução) com defaults 8/24; backend rejeitava valores diferentes com 400.
- **Causa:** UI modelada para dois prazos enquanto o domínio persiste apenas `Hours`.
- **Regra:** UI deve refletir o modelo de domínio; se houver payload legado com dois campos, normalizar no backend (ex.: `Max`) em vez de falhar.
- **Teste:** `Sla_settings_put_uses_max_when_response_and_resolution_differ` e coluna única em `SettingsSlaPage.tsx`.

### 2026-06-05 — Dashboard: métricas sem double counting
- **Erro:** `openTickets` incluía InProgress/InAnalysis e `inProgressTickets` somava de novo; `resolvedThisMonth` contava todo histórico fechado.
- **Causa:** Agregação reutilizava contagem “ativos” como “abertos” e não filtrava por mês.
- **Regra:** Cada métrica do painel deve ter definição única documentada; `open` = status Open; em andamento = InAnalysis + InProgress; resolvidos no mês = filtro por `ClosedAt`/`ResolvedAt`.
- **Teste:** `GetAsync_counts_open_in_analysis_and_in_progress_separately`, `GetAsync_resolved_this_month_excludes_older_closed_tickets`.

### 2026-06-05 — Endpoints duplicados confundem contrato
- **Erro:** `/api/v1/sla` e `/api/v1/settings/sla` coexistiam com comportamentos distintos.
- **Causa:** Evolução paralela sem deprecação.
- **Regra:** Um único endpoint canônico por recurso consumido pelo frontend; remover duplicatas legadas.
- **Teste:** Frontend e integração usam apenas `/api/v1/settings/sla`.

### 2026-06-05 — Anexos: nunca confiar no nome do arquivo de upload
- **Erro:** Upload usava `file.FileName` diretamente no caminho físico, permitindo tentativa de path traversal.
- **Causa:** Falta de normalização/isolamento do nome original versus nome persistido em disco.
- **Regra:** Sempre sanitizar com `Path.GetFileName`, gerar nome único para armazenamento e guardar o nome original apenas para exibição/auditoria.
- **Teste:** `Attachment_upload_sanitizes_storage_path_and_keeps_original_name` garante caminho sanitizado e nome persistido seguro.

### 2026-06-05 — Auth/autorização: validar acesso antes de mutação
- **Erro:** Comentário podia ser persistido antes da checagem de acesso final ao chamado.
- **Causa:** Endpoint validava existência do ticket, mas não acesso efetivo do usuário antes de gravar.
- **Regra:** Toda operação de escrita em chamado deve checar permissão de acesso/modificação antes de qualquer `SaveChanges`.
- **Teste:** `Comment_on_foreign_ticket_returns_not_found_or_forbidden_and_does_not_persist` garante bloqueio e ausência de persistência indevida.
