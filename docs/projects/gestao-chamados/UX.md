# UX — Gestão Chamados · Admin Categorias (ações por ícone)

## 1. Personas

| Persona | Perfil | Objetivo nesta tela |
|---------|--------|---------------------|
| **Admin corporativo** | Configura o sistema em qualquer cenário demo | Manter categorias e subcategorias alinhadas ao negócio |
| **Admin operacional** | Usa a tela esporadicamente | Editar ou desativar categorias com rapidez e segurança |

**Dores atuais:** botões textuais na tabela quebram consistência visual; `window.confirm` é abrupto e não acessível.

## 2. Jornada

1. Admin acessa **Categorias** na sidebar.
2. Cria ou edita categoria no formulário superior (fluxo inalterado).
3. Na tabela, identifica linha → **ícone lápis** (editar) ou **ícone lixeira** (desativar).
4. Desativar abre modal de confirmação → confirma ou cancela.
5. Linha inativa aparece atenuada com badge vermelho.

## 3. Arquitetura da informação

- Rota: `/settings/categories`
- Menu: sidebar, item **Categorias** (Admin, todos os cenários)
- Hierarquia: header da página → formulário → tabela de categorias

## 4. Wireframes descritivos

### 4.1 Formulário (topo)

- Título: "Nova categoria" / "Editar categoria"
- Campos: Nome, Categoria pai, Prioridade padrão, Ordem
- Ações primárias: botão texto **Criar/Salvar** (`.btn-primary`)
- Cancelar edição: `.btn-secondary` com `XIcon` (16px) + texto "Cancelar"

### 4.2 Tabela

| Coluna | Conteúdo |
|--------|----------|
| Nome | Texto |
| Tipo | Raiz / Subcategoria |
| Categoria pai | Nome ou `-` |
| Prioridade padrão | Label legível |
| Ordem | Número |
| Status | Badge verde **Ativa** / vermelho **Inativa** |
| Ações | Grupo de ícones (ver §5) |

- Linha inativa: `<tr className="row-muted">` (opacity ~0.55)

### 4.3 Coluna Ações (icon-action)

```
[ ✏️ ] [ 🗑️ ]
```

- Container: `.icon-action-group`
- Editar: `.icon-action-btn` + `PencilIcon` 16px — `aria-label="Editar {nome}"`, `title="Editar"`, `disabled` se inativa
- Desativar: `.icon-action-btn.icon-action-btn--danger` + `TrashIcon` 16px — só se `isActive`; `aria-label="Desativar {nome}"`, `title="Desativar"`

### 4.4 Modal ConfirmDeactivateCategoryModal

Espelha `ConfirmDeleteUserModal`, **sem campo de senha**.

- Título: "Confirmar desativação"
- Mensagem: "Você está prestes a desativar **{nome}**." + aviso opcional se houver subcategorias ativas
- Botões: Cancelar (secondary) · Desativar (primary + `.dangerBtn`)
- Props: `open`, `categoryName`, `hasChildren`, `loading`, `error?`, `onConfirm`, `onCancel`

## 5. Design system

Reutilizar tokens existentes em `frontend/src/index.css`:

- `.icon-action-group`, `.icon-action-btn`, `.icon-action-btn--danger`
- `.badge`, `.badge-success`, `.badge-danger`
- `.row-muted`
- Modal: copiar estrutura/CSS de `ConfirmDeleteUserModal.module.css`

**Cor (intenção):** verde = ativo/confiança; vermelho = inativo/perigo — sem novas cores.

## 6. Regras UX

| Estado | Comportamento |
|--------|---------------|
| Loading | Spinner centralizado (existente) |
| Erro API | `.alert.alert-error` no topo |
| Sucesso desativar | Fechar modal; atualizar linha(s) para inativa |
| Empty table | Manter tabela vazia (sem escopo extra) |
| Confirmação | Modal — **nunca** `window.confirm` |

## 7. Critérios de usabilidade

- Ações destrutivas exigem segundo passo (modal)
- Ícones com `aria-label` descritivo
- Foco gerenciável no modal (Escape via backdrop click + botão Cancelar)
- Consistência visual com `AdminUsersPage`

## 8. Critérios de aceite visual

- [ ] Coluna Ações usa apenas ícones (sem botões textuais Editar/Desativar)
- [ ] Status usa badges coloridos
- [ ] Linhas inativas com `row-muted`
- [ ] Desativar abre modal dedicado
- [ ] Cancelar edição exibe `XIcon`
- [ ] Nenhuma classe CSS nova obrigatória além do modal (pode reutilizar CSS do delete modal)

---

**Handoff Shuri:** implementar `ConfirmDeactivateCategoryModal`, atualizar `AdminCategoriesPage.tsx`, testes Vitest do modal e da página se aplicável.

---

# UX — Novo Chamado · Anexos na criação

## 1. Personas

| Persona | Perfil | Objetivo |
|---------|--------|----------|
| **Solicitante** | Abre chamados no dia a dia | Anexar evidência (print, PDF) já na abertura |
| **Atendente/Admin** (cenário Completo) | Mesmo fluxo interno | Evitar ida e volta ao detalhe só para anexar |

**Disponibilidade:** anexos habilitados em **todos os cenários demo** (Essencial, Recomendado e Completo). A UI usa `FeatureGate feature="attachments"`, sempre ativo nos três perfis demo.

## 2. Jornada

1. Usuário preenche título, descrição, categoria e prioridade.
2. (Opcional) Clica **Anexar arquivo** → seleciona PDF/PNG/JPG (máx. 10 MB).
3. Arquivo aparece na lista de pendentes; pode remover antes de enviar.
4. Clica **Abrir chamado** → sistema cria chamado → envia anexos em sequência → redireciona ao detalhe.
5. Se upload falhar após criar chamado: exibir erro e ainda navegar ao detalhe (anexos restantes podem ser enviados lá).

## 3. Arquitetura da informação

- Rota: `/tickets/new` (`NewTicketPage`)
- Bloco **Anexos (opcional)** entre campo Prioridade e botão submit
- Envolvido em `<FeatureGate feature="attachments">`

## 4. Wireframes descritivos

```
┌─ Form card ─────────────────────────────┐
│  Título, Descrição, Categoria...        │
│  Prioridade [select]                    │
│                                         │
│  ── Anexos (opcional) ──                │
│  [ 📎 Anexar arquivo ]  ← btn-secondary │
│  hint: PDF, PNG ou JPG — máx. 10 MB     │
│                                         │
│  • relatorio.pdf (245 KB)  [✕]          │
│  • captura.png (1,2 MB)    [✕]          │
│                                         │
│  [ ⊕ Abrir chamado ]                    │
└─────────────────────────────────────────┘
```

### Botão Anexar
- Padrão idêntico a `TicketDetailPage`: `.file-upload` > `.btn.btn-secondary.btn-sm` + `PaperclipIcon size={16}` + texto **Anexar arquivo**
- `input[type=file]` hidden, `accept=".pdf,.png,.jpg,.jpeg"`
- `title` tooltip: "PDF, PNG ou JPG — máx. 10 MB"

### Lista de pendentes
- Reutilizar `.attachment-list` (mesma estrutura visual do detalhe)
- Cada item: nome + tamanho formatado + botão remover (`icon-action-btn` + `XIcon`, `aria-label="Remover {nome}"`)
- Empty: nenhuma lista (só botão anexar)

### Submit
- Manter botão primário existente com `PlusCircleIcon`
- Durante envio com anexos: label "Salvando..." / "Enviando anexos..."

## 5. Design system

- Ícone: `PaperclipIcon` (já existente)
- Botões: `.btn-secondary` para anexar; `.icon-action-btn` para remover item
- Lista: `.attachment-list`, `.file-icon` (📎 emoji ou manter consistência com detalhe)
- Utilitário: `formatFileSize` de `utils/labels` ou equivalente
- **Sem novos tokens CSS** — reutilizar `.file-upload`, `.attachment-list`, `.form-card`

## 6. Regras UX

| Estado | Comportamento |
|--------|---------------|
| Feature off | Seção não renderizada |
| Arquivo > 10 MB | Erro inline antes de adicionar à lista |
| Tipo inválido | Erro inline |
| Loading submit | Desabilitar anexar e submit |
| Sucesso | Navigate `/tickets/{id}` |
| Erro criação | Manter na página, alert-error |
| Erro upload pós-criação | alert-error + navigate mesmo assim |

## 7. Critérios de usabilidade

- Anexo opcional — não bloqueia abertura sem arquivo
- Feedback visual dos arquivos selecionados antes do envio
- Remoção de pendente sem recarregar página
- Acessibilidade: labels, aria-label no remover

## 8. Aceite visual

- [ ] Botão com ícone `PaperclipIcon` + texto "Anexar arquivo"
- [ ] Só visível no cenário Completo (FeatureGate)
- [ ] Lista de pendentes com opção remover
- [ ] Fluxo create + uploadAttachment após criar
- [ ] Estilo alinhado ao bloco de anexos do TicketDetailPage

**Handoff Shuri:** atualizar `NewTicketPage.tsx`, extrair helper `formatFileSize` se duplicado, testes Vitest opcionais para lista de pendentes.
