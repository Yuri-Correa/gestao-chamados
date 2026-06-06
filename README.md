# Gestão de Chamados

Sistema web de abertura e gerenciamento de chamados técnicos — **versão Completa** para portfólio/demo, com **10 usuários demo** que simulam três cenários comerciais (Essencial, Recomendado e Completo) via feature flags de visibilidade e permissões.

> **Multi-repo (recomendado):** o projeto foi dividido em repositórios especializados:
> - [gestao-chamados-api](https://github.com/Yuri-Correa/gestao-chamados-api) — backend .NET
> - [gestao-chamados-web](https://github.com/Yuri-Correa/gestao-chamados-web) — frontend React
> - [gestao-chamados-infra](https://github.com/Yuri-Correa/gestao-chamados-infra) — Docker Compose e docs
>
> Este repositório (**monorepo legado**) mantém o histórico completo; novos clones devem preferir os três repos acima.

**Repositório:** https://github.com/Yuri-Correa/gestao-chamados

---

## Índice

1. [O que este sistema faz](#1-o-que-este-sistema-faz)
2. [Stack e estrutura](#2-stack-e-estrutura)
3. [Tutorial — rodar do zero](#3-tutorial--rodar-do-zero)
4. [Login e cenários demo](#4-login-e-cenários-demo)
5. [Checklist de homologação](#5-checklist-de-homologação)
6. [Funcionalidades entregues](#6-funcionalidades-entregues)
7. [Desenvolvimento local](#7-desenvolvimento-local)
8. [API REST](#8-api-rest)
9. [Banco, migrations e e-mail](#9-banco-migrations-e-e-mail)
10. [Testes e cobertura](#10-testes-e-cobertura)
11. [Git e contribuição](#11-git-e-contribuição)
12. [Notas técnicas](#12-notas-técnicas)
13. [Equipe](#13-equipe)
14. [Licença](#14-licença)

---

## 1. O que este sistema faz

| Área | Descrição |
|------|-----------|
| **Autenticação** | Login JWT, logout, recuperação de senha (link no log quando SMTP está vazio) |
| **Chamados** | Criar, editar, filtrar, comentários, histórico, atribuição de responsável |
| **Portal público** | Abertura de chamado sem login em `/abrir-chamado` (contato + detalhes) |
| **Perfis** | Administrador, Atendente (analista), Solicitante (cliente) |
| **Cenários demo** | Essencial / Recomendado / Completo — mesmo código, visibilidade diferente |
| **Notificações** | In-app (Recomendado e Completo) |
| **Relatórios** | Por cliente (CNPJ/documento) e por analista, com filtros na tela |
| **SLA** | Configuração por prioridade e badges de atraso (Completo) |
| **Anexos** | Upload PDF/imagem (todos os cenários) |
| **LGPD** | Consentimento (Completo) |
| **Admin** | CRUD de usuários com soft delete (Completo) |
| **Infra** | Docker Compose (Postgres + API + nginx), logs no console |

O **código é único** (versão Completa). Essencial e Recomendado são **demonstrações de visibilidade** — menus ocultos e API retorna `403` para recursos bloqueados.

---

## 2. Stack e estrutura

| Camada | Tecnologia |
|--------|------------|
| API | .NET 8, EF Core, JWT, Swagger, Serilog |
| Banco | PostgreSQL 16 |
| Frontend | React 18, TypeScript, Vite |
| E-mail | MailKit (fallback para log) |
| Infra | Docker Compose, nginx |

```
gestao-chamados/
├── src/
│   ├── GestaoChamados.Api/           # API REST
│   ├── GestaoChamados.Application/   # DTOs
│   ├── GestaoChamados.Domain/        # Entidades, enums, feature flags
│   └── GestaoChamados.Infrastructure/# EF, serviços, seed, reports
├── frontend/                         # SPA React
├── tests/GestaoChamados.Tests/     # Unitários + integração HTTP
├── scripts/                          # Cobertura, migrations, start-local
├── docker-compose.yml
├── Dockerfile.api
└── coverage.runsettings
```

---

## 3. Tutorial — rodar do zero

### Pré-requisitos

- **Docker Desktop** (recomendado), ou
- .NET 8 SDK + Node.js 20 LTS + PostgreSQL 16

### Passo 1 — Clonar

```powershell
git clone https://github.com/Yuri-Correa/gestao-chamados.git
cd gestao-chamados
```

### Passo 2 — Subir o sistema

**Opção A — Docker (recomendado)**

```powershell
docker compose up --build
```

| Serviço | URL completa |
|---------|----------------|
| **Aplicação (login)** | http://127.0.0.1:8080/ |
| **Swagger (API)** | http://127.0.0.1:5000/swagger/index.html |

**Opção B — Script híbrido**

```powershell
.\scripts\start-local.ps1
# Em outro terminal:
cd frontend
npm install
npm run dev
```

| Serviço | URL completa |
|---------|----------------|
| **Aplicação (login)** | http://127.0.0.1:5173/ |
| **Swagger (API)** | http://127.0.0.1:5000/swagger/index.html |

**Opção C — Manual**

```powershell
docker compose up postgres -d
dotnet run --project src/GestaoChamados.Api
cd frontend && npm install && npm run dev
```

> Use sempre `http://` no navegador. Se `localhost` não abrir, use `127.0.0.1`.

### Passo 3 — Login

Senha de **todos** os usuários demo: **`Demo@123`**

Entre com `admin.completo@demo.local` para ver todas as funcionalidades.

### Passo 4 — Parar

```powershell
docker compose down
# Apagar dados do banco também:
docker compose down -v
```

---

## 4. Login e cenários demo

### Usuários por cenário

| Cenário | Admin | Atendente | Solicitante | Extra |
|---------|-------|-----------|-------------|-------|
| **Essencial** | `admin.essencial@demo.local` | `atendente.essencial@demo.local` | `solicitante.essencial@demo.local` | — |
| **Recomendado** | `admin.recomendado@demo.local` | `atendente.recomendado@demo.local` | `solicitante.recomendado@demo.local` | — |
| **Completo** | `admin.completo@demo.local` | `atendente.completo@demo.local` | `solicitante.completo@demo.local` | `solicitante2.completo@demo.local` (mesmo CNPJ Acme) |

Na tela de login há atalhos agrupados por cenário.

### Feature flags por cenário

| Recurso | Essencial | Recomendado | Completo |
|---------|:---------:|:-----------:|:--------:|
| Painel único | ✅ | — | — |
| Painéis por perfil | — | ✅ | ✅ |
| Notificações in-app | — | ✅ | ✅ |
| Relatórios (tela com filtros) | — | ✅ | ✅ |
| E-mail (log ou SMTP) | — | — | ✅ |
| Anexos | ✅ | ✅ | ✅ |
| SLA configurável + atraso | — | — | ✅ |
| LGPD | — | — | ✅ |
| Gestão de usuários | — | — | ✅ |

Cada usuário carrega `DemoScenario` no JWT. Backend e frontend aplicam as flags — API retorna `403` para recursos bloqueados.

### Documento do cliente (CNPJ/CPF)

Solicitantes possuem `ClientDocumentType`, `ClientDocumentNumber` e `OrganizationName` para agrupar relatórios por organização.

---

## 5. Checklist de homologação

Use o perfil **Completo** (`admin.completo@demo.local` / `Demo@123`) e marque:

- [ ] Login e logout
- [ ] Recuperar senha — link aparece no log da API se SMTP vazio
- [ ] Listar chamados (busca, categoria, status)
- [ ] Criar chamado em `/tickets/new`
- [ ] Detalhe: comentário, mudar status (fechar, cancelar, reabrir)
- [ ] Notificações (Recomendado/Completo)
- [ ] **Relatórios** (`/reports`, Recomendado/Completo):
  - Filtro **Tipo:** Cliente ou Analista (admin/atendente)
  - Filtro **CNPJ/documento** (cliente) ou **nome** (analista)
  - Solicitante: apenas visão cliente com CNPJ/documento
- [ ] Usuários — criar, editar, excluir (soft) como admin Completo
- [ ] Editar chamado e atribuir responsável
- [ ] Anexos — upload na criação e na tela de detalhe (todos os cenários)
- [ ] SLA e LGPD (Completo)
- [ ] Testes backend: `dotnet test` e `.\scripts\check-coverage.ps1`
- [ ] Testes frontend: `cd frontend && npm test`

**Acompanhar logs:**

```powershell
docker compose logs -f api
```

Observe: HTTP, e-mails demo, reset de senha, erros `403` por cenário.

---

## 6. Funcionalidades entregues

| Requisito | Status |
|-----------|:------:|
| Login JWT + usuários demo (3 cenários) | ✅ |
| Feature flags por cenário | ✅ |
| CRUD chamados (criar, editar, status, filtros) | ✅ |
| Comentários e histórico | ✅ |
| Notificações in-app | ✅ |
| E-mail SMTP (MailKit) + fallback log | ✅ |
| Recuperação de senha | ✅ |
| Anexos (upload API + UI) | ✅ |
| SLA configurável + badges atraso | ✅ |
| Relatórios por perfil com filtros (tela) | ✅ |
| Dashboard por perfil | ✅ |
| LGPD consentimento | ✅ |
| Admin usuários (CRUD + soft delete) | ✅ |
| Atribuição manual (assignee) | ✅ |
| EF Core Migrations | ✅ |
| Docker Compose | ✅ |
| Testes (unit + integração) | ✅ |

**Versão:** Completo (demo produção) · **Status:** entrega 100%

---

## 7. Desenvolvimento local

### API (.NET)

```powershell
docker compose up postgres -d
dotnet run --project src/GestaoChamados.Api
```

API: http://127.0.0.1:5000/swagger/index.html

### Frontend (Vite + hot reload)

```powershell
cd frontend
npm install
npm run dev
```

UI: http://127.0.0.1:5173/ — proxy `/api` → http://127.0.0.1:5000

### Build de produção (frontend)

```powershell
cd frontend
npm run build
```

### Solução de problemas

| Problema | O que fazer |
|----------|-------------|
| Porta 8080/5000 em uso | `docker compose down` ou altere portas no `docker-compose.yml` |
| Navegador não abre após digitar endereço | Use `http://127.0.0.1:8080/` e pressione Enter |
| Login falha após `docker compose down -v` | Seed recria usuários com `Demo@123` |
| Tela em branco após rebuild | Ctrl+Shift+R no navegador |
| Docker build da API falha | `Dockerfile.api` restaura só o projeto Api (sem pasta tests) |

---

## 8. API REST

Base: `/api/v1` · Documentação interativa: http://127.0.0.1:5000/swagger/index.html

| Recurso | Métodos | Observação |
|---------|---------|------------|
| `/auth/login`, `/auth/me`, `/auth/demo-accounts` | POST, GET | JWT |
| `/auth/forgot-password`, `/auth/reset-password` | POST | Token no log se sem SMTP |
| `/tickets` | GET, POST | Filtros por perfil |
| `/tickets/{id}` | GET, PUT | Assignee para admin/atendente |
| `/tickets/{id}/comments` | POST | Auth antes de gravar |
| `/tickets/{id}/attachments` | POST | Todos os cenários; path sanitizado |
| `/dashboard/stats` | GET | Métricas por perfil |
| `/notifications` | GET, PATCH | Recomendado/Completo |
| `/reports/overview` | GET | Escopo por perfil; filtros no frontend |
| `/settings/sla` | GET, PUT | Completo |
| `/users` | GET, POST, PUT, DELETE | Admin Completo |
| `/lgpd/consent` | GET, POST | Completo |

Respostas de erro: JSON `{ message }` ou Problem Details; feature bloqueada → `403`.

---

## 9. Banco, migrations e e-mail

### Migrations

A API aplica migrations automaticamente na subida (`MigrateAsync`).

Desenvolvimento manual:

```powershell
docker compose up postgres -d
.\scripts\update-database.ps1
```

Nova migration após alterar entidades:

```powershell
.\scripts\add-migration.ps1 -Name NomeDaMigration
```

### E-mail (SMTP)

Por padrão (`Smtp__Host` vazio) os e-mails vão para o **log da API** — ideal para demo.

Para envio real, configure no `docker-compose.yml` ou variáveis de ambiente:

```env
Smtp__Host=smtp.seudominio.com
Smtp__Port=587
Smtp__User=usuario
Smtp__Password=senha
Smtp__From=noreply@seudominio.com
App__ResetPasswordBaseUrl=http://127.0.0.1:8080/reset-password
```

Falha no SMTP cai back para log sem derrubar a API.

**Pós-demo (cadastro de usuários):** fora do modo demonstração, ao cadastrar um novo usuário o sistema deve enviar um e-mail para o endereço informado com link para **definição da senha inicial**. Detalhes em [§12 — Pós-demo: cadastro e definição de senha](#pós-demo-cadastro-de-usuário-e-definição-de-senha).

### Monitoramento (demo/portfólio)

Logs **somente no console** — sem arquivo, sem serviço externo.

```powershell
docker compose logs -f api
# ou terminal do dotnet run
```

---

## 10. Testes e cobertura

### Executar testes

**Backend:**

```powershell
dotnet test
```

**Frontend:**

```powershell
cd frontend
npm test
```

Relatório detalhado (backend):

```powershell
.\scripts\run-coverage.ps1
```

### Gate para push

| | |
|---|---|
| **Piso backend (obrigatório)** | ≥ **90%** linhas passíveis — `.\scripts\check-coverage.ps1` exit 0 |
| **Meta backend** | **100%** linhas passíveis quando viável |
| **Frontend** | `npm test` e `npm run build` sem falhas |

### Escopo elegível backend (`coverage.runsettings`)

| Incluído | Excluído |
|----------|----------|
| `GestaoChamados.Domain` | `GestaoChamados.Api` (coberto por integração HTTP) |
| `GestaoChamados.Infrastructure` (serviços, reports) | `Infrastructure.Seed`, `Migrations/` |

Integração HTTP cobre controllers; unitários cobrem serviços e domínio.

---

## 11. Git e contribuição

### Commits

Use mensagens curtas em português com prefixo convencional:

```
feat: descrição da funcionalidade
fix: descrição da correção
test: descrição dos testes
docs: descrição da documentação
chore: manutenção ou tooling
```

### Push

Antes de enviar ao remoto:

1. `dotnet test`
2. `.\scripts\check-coverage.ps1` (exit 0, ≥ 90%)
3. `cd frontend && npm test && npm run build`

O push requer revisão do maintainer quando aplicável.

---

## 12. Notas técnicas

Registro de decisões e armadilhas encontradas durante o desenvolvimento.

### SLA: contrato API estável entre front e back

- **Problema:** Frontend enviava `{ priority, responseHours, resolutionHours }`; backend aceitava só `{ priority, hours }`.
- **Regra:** Endpoints consumidos pela UI devem aceitar o payload da tela e devolver JSON quando a tela depende do retorno.
- **Teste:** `Sla_settings_put_accepts_frontend_payload_and_returns_updated_list`

### SLA UI: um campo quando o domínio tem um valor

- **Problema:** Colunas resposta/resolução com defaults distintos; domínio persiste apenas `Hours`.
- **Regra:** UI reflete o domínio; normalizar no backend (`Max`) se payload legado tiver dois campos.
- **Teste:** `Sla_settings_put_uses_max_when_response_and_resolution_differ`

### Dashboard: métricas sem double counting

- **Problema:** `openTickets` incluía InProgress; resolvidos no mês contava histórico completo.
- **Regra:** `open` = Open; em andamento = InAnalysis + InProgress; resolvidos no mês = filtro por data de fechamento.
- **Teste:** `GetAsync_counts_open_in_analysis_and_in_progress_separately`

### Endpoints duplicados confundem contrato

- **Regra:** Um endpoint canônico por recurso (`/api/v1/settings/sla`).

### Anexos: nunca confiar no nome do arquivo

- **Regra:** `Path.GetFileName`, nome único em disco, original só para exibição.
- **Teste:** `Attachment_upload_sanitizes_storage_path_and_keeps_original_name`

### Auth: validar acesso antes de mutação

- **Regra:** Checar permissão antes de qualquer `SaveChanges` em chamado.
- **Teste:** `Comment_on_foreign_ticket_returns_not_found_or_forbidden_and_does_not_persist`

### Painel: densidade responsiva — evitar “mar de branco”

- **Problema:** KPIs sozinhos no topo com `max-width` fixo e sem painéis secundários deixam >70% da viewport vazia em desktop; parece layout quebrado.
- **Regra:** Telas de dashboard devem usar **largura total** do conteúdo (`width: 100%`), grid de KPIs que **preenche a linha** e, no mínimo, painéis complementares (breakdown por status/prioridade + ações rápidas) quando a API fornece os dados.
- **Teste:** `DashboardMetrics` renderiza KPIs + “Por status” + “Ações rápidas”; validar visualmente em ≥1024px que não há faixa vazia dominante à direita ou abaixo.

### UI: tema claro suave e modo escuro

- **Problema:** Fundo branco puro (`#fff`) causa fadiga; ausência de tema escuro. No tema claro, fundos near-white colapsavam a hierarquia (página, cards, inputs e hover de tabela pareciam o mesmo branco).
- **Regra:** Tokens em `index.css` — claro com cinza-azulado em camadas distinguíveis (`--bg-page` `#d8e0eb` → `--bg-surface` `#e6ecf4` → `--bg-muted` `#dce4ee` → `--bg-hover-row` `#cdd5e2`); `--surface` é alias de `--bg-surface` (evita branco do browser em selects/`.form-card`). Badges e prioridades usam tokens pastel (~L80–88), nunca near-white hardcoded. Escuro via `data-theme="dark"` com overrides próprios. Toggle na topbar (à esquerda das notificações) e no login (canto superior direito); persistir em `localStorage` (`gc-theme`); preferência do sistema só na 1ª visita; script inline em `index.html` evita FOUC.
- **Teste:** `ThemeToggle` alterna tema e persiste `gc-theme`.

### UI: filtros e selects com focus consciente

- **Problema:** Selects de filtros (Relatórios/listagens) exibiam borda preta nativa no foco e label colada ao controle, inconsistente com o restante dos inputs.
- **Regra:** Padrão `.filter-field` — coluna com label acima do controle (gap ≥ `0.35rem`), select com `--bg-surface` + borda `--border-subtle` + `--radius-sm`; foco sem borda nativa, com `border: --accent` e ring `0 0 0 3px var(--accent-ring)`. Linha `.filters-row` com `flex-wrap` e `align-items: flex-end`. Mesmo focus aplicado a selects de `.form-grid`/`.form-card`.

### UI: refresh estético v2 (sistema de design)

- **Objetivo:** Modernizar a estética corporativa sem alterar funcionalidade — hierarquia visual clara, proporções confortáveis e cor consciente (calma, sem exageros), preservando fluxos e contratos de API.
- **Tokens:** Espaçamento em escala 4px (`--space-xs` `0.35rem` → `--space-sm` `0.75rem` → `--space-md` `1.25rem` → `--space-lg` `1.5rem`); elevação por sombra leve no lugar de borda pesada (`--shadow-card`, `--shadow-topbar`) com `--radius-lg` `12px`; tipografia com título de página `1.5rem`/600 (`letter-spacing -0.02em`), título de card `0.9375rem`/600 e KPI `1.875rem`/700.
- **Componentes:** `.page` em flex column com gap `--space-md`; `.card` com `--radius-lg` + `--shadow-card`; `.stat-card` com barra accent lateral (3px, sem border-top); `.topbar` sticky com sombra sutil e backdrop blur; `.table-wrap` com thead em fundo muted; `.btn-primary` com sombra accent leve e `min-height 40px`.
- **Aceite:** ritmo vertical consistente, cards distinguíveis do fundo, topbar com separação leve, KPIs com accent lateral, tema escuro sem regressão e zero alteração de fluxos/APIs.
- **Arquivos:** `frontend/src/index.css`, `Layout.module.css`, `LoginPage.module.css`.

### Layout: responsivo e foco na navegação

- **Problema:** Perfil expandido ocupava >50% da sidebar comprimindo a navegação; breakpoint empilhava a sidebar acima do conteúdo, reduzindo área útil; scroll da página movia a sidebar junto com o conteúdo em desktop.
- **Regra:** Desktop (≥1024px) com sidebar 260px **fixa** (`height: 100vh`, shell sem scroll) e **somente** `.main` com `overflow-y: auto`; nav `flex:1` com scroll próprio e perfil recolhido no rodapé (accordion de recursos fechado por padrão). Tablet/mobile (<1024px) com nav em drawer overlay e perfil em bottom sheet, `body` em `overflow: hidden` enquanto abertos; fechar drawer ao navegar e sheet ao tocar o backdrop. Status do painel sempre em PT-BR.
- **Arquivos:** `Layout.tsx`, `Layout.module.css`, `DashboardPage.tsx`, `DashboardMetrics.tsx`, `index.css`.

### Pós-demo: cadastro de usuário e definição de senha

- **Contexto:** Na demo, usuários vêm do seed com senha `Demo@123`. Em produção, o administrador cadastra novos usuários pela gestão (Completo).
- **Regra prevista:** Ao concluir o cadastro de um novo usuário, enviar **e-mail para o endereço cadastrado** com link seguro e temporário para **definir a senha inicial** (mesmo padrão da recuperação de senha: token + página de reset/definição no front).
- **Requisitos:** SMTP configurado; `App__ResetPasswordBaseUrl` com a URL pública do front; envio somente após persistência bem-sucedida; falha de envio registrada em log, sem senha em texto claro no e-mail.
- **Status:** Não implementado — requisito documentado para go-live fora da demo.

### Admin usuários: exclusão e edição com confirmação por senha

- **Regra:** Ações da tabela usam ícones (editar/excluir). **Excluir** e **atualizar** abrem modal pedindo a **senha do administrador logado**. API valida `currentPassword` no `PUT` e `DELETE /users/{id}`.
- **Teste:** `SoftDelete_requires_admin_password` · `Update_requires_admin_password` (integração) · `SoftDeleteAsync_*` · `UpdateAsync_reactivates_deleted_user` (unitário) · `ConfirmDeleteUserModal` · `ConfirmEditUserModal` (Vitest).

### UI: ritmo entre campos e botões em formulários

- **Problema:** Botões de ação colados ao último campo (`.form-card` sem coluna flex; `.action-row` sem respiro após `.form-grid`).
- **Regra:** `.form-card` em coluna flex com `gap: 1rem`; margem extra `--space-xs` antes de `.action-row` e botões submit (`margin-top` + `align-self: flex-start`).

### Portal público: abertura de chamado sem login

- **Rota:** `/abrir-chamado` (SPA) · `POST /api/v1/tickets/public` (`[AllowAnonymous]`).
- **Formulário:** dados de contato (nome, e-mail, telefone opcional) + título, descrição, categoria e prioridade sugerida. Layout auth (card central, toggle de tema).
- **Confirmação na demo:** `window.alert` com número do chamado após sucesso — **sem envio real de e-mail na UI**.
- **E-mail encaminhado (produção):** `TicketService.SendTicketOpenedConfirmationAsync` registra envio via `EmailService` (log quando SMTP vazio); ativar SMTP + template para go-live.
- **Login:** link “Abrir chamado pelo portal público” na tela de login.
- **Teste:** `CreatePublicAsync_registers_ticket_for_contact` (unitário) · `Public_create_does_not_require_auth` (integração).

### Detalhe do chamado: status por dropdown

- **Problema:** Vários botões de status (“Em andamento”, “Resolver”, etc.) poluíam a toolbar e geravam cliques acidentais.
- **Regra:** Painel único com `<select>` de status + botão **Confirmar status** (desabilitado se status igual ao atual). Hero card com número, título e badges; layout 2 colunas (descrição/comentários + metadados/anexos).
- **Confirmação na demo:** `window.alert` após alteração bem-sucedida.
- **E-mail encaminhado (produção):** `SendTicketStatusConfirmationAsync` no `UpdateAsync` quando status muda — log SMTP na demo.
- **Arquivos:** `TicketDetailPage.tsx`, `ticketStatuses.ts`, `index.css` (`.ticket-detail__*`).

### UI: ícones em botões (auditoria P0–P2)

- **Escopo:** Padrão `icon-action-btn` estendido a notificações, relatórios e layout; CTAs primárias com ícone + texto (`gap: 6px`); ícone-only só em listas/tabelas com `aria-label` + `title`.
- **P0:** NotificationsPage (`CheckCircleIcon`, `ExternalLinkIcon`); ReportsPage expand/collapse (`ChevronDown`/`ChevronUp`); TicketsList “Novo chamado” (`PlusIcon`).
- **P1/P2:** Layout (`MenuIcon`, `XIcon`, `LogOutIcon`, chevrons SVG); TicketDetail, SLA, auth e portal com ícones contextuais.
- **Unicode removido:** `☰` e `✕` substituídos por SVG em `Icons.tsx` (`strokeWidth 1.75`).
- **Arquivos:** `frontend/src/components/icons/Icons.tsx`, páginas listadas acima, `index.css` (`.btn`, `.icon-action-btn`).
- **Teste:** `Icons.test.tsx` (Vitest) · validação visual manual em tema claro/escuro.

### Roadmap: embed em sites de clientes (futuro)

- **Contexto:** O portal `/abrir-chamado` e `POST /api/v1/tickets/public` já permitem abertura anônima; isso é base para acoplamento externo, mas **não** equivale a plugin pronto para e-commerce ou hospedagem.
- **Fase 1 (MVP embed):** iframe ou link com `tenantId` + branding por config; restringir CORS e exigir API key no endpoint público; rate limit e CAPTCHA anti-spam.
- **Fase 2:** widget JS (`<script>` + Shadow DOM) reutilizando a mesma API pública.
- **Fase 3:** integrações nativas sob demanda (ex.: WooCommerce, Shopify, painéis de hospedagem) — cada plataforma exige plugin próprio; lógica central permanece na API.
- **Pré-requisitos de produção:** multi-tenant (isolamento por cliente B2B), chave por origem, campos customizados (ex.: `#pedido`), LGPD no embed; **restringir CORS** (hoje `AllowAnyOrigin` na demo) e rate limit no `POST /tickets/public`.
- **Status:** Possibilidade documentada — **não implementado** nesta demo.

---

## 13. Equipe

Mesma equipe do [controle-estoque](https://github.com/Yuri-Correa/controle-estoque).

| Pessoa | GitHub | Papel |
|--------|--------|-------|
| Yuri Correa | [@Yuri-Correa](https://github.com/Yuri-Correa) | Maintainer |
| Bill Kato | [@BILLKATO](https://github.com/BILLKATO) | Colaborador (write) |

Para solicitar acesso, abra uma issue ou contate o maintainer.

---

## 14. Licença

Projeto de demonstração / portfólio — uso conforme política do repositório.
