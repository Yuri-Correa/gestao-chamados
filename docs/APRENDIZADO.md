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
