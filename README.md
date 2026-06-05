# Gestão de Chamados

Sistema web de abertura e gerenciamento de chamados técnicos — **versão Completa** para portfólio/demo, com **10 usuários demo** que simulam três cenários comerciais (Essencial, Recomendado e Completo) via feature flags de visibilidade e permissões.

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
11. [Git, checkpoints e push](#11-git-checkpoints-e-push)
12. [Histórico de checkpoints](#12-histórico-de-checkpoints)
13. [Agentes de IA (pipeline)](#13-agentes-de-ia-pipeline)
14. [Registro de aprendizado](#14-registro-de-aprendizado)
15. [Equipe](#15-equipe)
16. [Licença](#16-licença)

---

## 1. O que este sistema faz

| Área | Descrição |
|------|-----------|
| **Autenticação** | Login JWT, logout, recuperação de senha (link no log quando SMTP está vazio) |
| **Chamados** | Criar, editar, filtrar, comentários, histórico, atribuição de responsável |
| **Perfis** | Administrador, Atendente (analista), Solicitante (cliente) |
| **Cenários demo** | Essencial / Recomendado / Completo — mesmo código, visibilidade diferente |
| **Notificações** | In-app (Recomendado e Completo) |
| **Relatórios** | Por cliente (CNPJ/documento), por analista, PDF com escopo por perfil |
| **SLA** | Configuração por prioridade e badges de atraso (Completo) |
| **Anexos** | Upload PDF/imagem (Completo) |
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
| PDF | QuestPDF |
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
| Relatórios (tela + PDF) | — | ✅ | ✅ |
| E-mail (log ou SMTP) | — | — | ✅ |
| Anexos | — | — | ✅ |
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
  - Solicitante: chamados por CNPJ/documento (somente os seus)
  - Atendente: indicadores + clientes atendidos (somente atribuídos a você)
  - Admin: todos os clientes, todos os analistas + PDF
- [ ] Usuários — criar, editar, excluir (soft) como admin Completo
- [ ] Editar chamado e atribuir responsável
- [ ] Anexos — upload na tela de detalhe (Completo)
- [ ] SLA e LGPD (Completo)
- [ ] Testes: `dotnet test` e `.\scripts\check-coverage.ps1`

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
| Relatórios por perfil + PDF (QuestPDF) | ✅ |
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
| `/tickets/{id}/attachments` | POST | Completo; path sanitizado |
| `/dashboard/stats` | GET | Métricas por perfil |
| `/notifications` | GET, PATCH | Recomendado/Completo |
| `/reports/overview`, `/reports/tickets.pdf` | GET | Escopo por perfil |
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

### Monitoramento (demo/portfólio)

Logs **somente no console** — sem arquivo, sem serviço externo.

```powershell
docker compose logs -f api
# ou terminal do dotnet run
```

---

## 10. Testes e cobertura

### Executar testes

```powershell
dotnet test
```

Relatório detalhado:

```powershell
.\scripts\run-coverage.ps1
```

### Gate para push

| | |
|---|---|
| **Piso (obrigatório)** | ≥ **90%** linhas passíveis — `.\scripts\check-coverage.ps1` exit 0 |
| **Meta (sempre perseguir)** | **100%** quando viável — o piso não é teto |

### Escopo elegível (`coverage.runsettings`)

| Incluído | Excluído |
|----------|----------|
| `GestaoChamados.Domain` | `GestaoChamados.Api` (coberto por integração HTTP) |
| `GestaoChamados.Infrastructure` (serviços, reports) | `Infrastructure.Seed`, `Migrations/` |

Integração HTTP cobre controllers; unitários cobrem serviços e domínio.

---

## 11. Git, checkpoints e push

### Regra de Git

| Ação | Aprovação? | Quando |
|------|:----------:|--------|
| **Commit** | **Não** | Obrigatório ao concluir cada checkpoint (CP-NNN). Commit local automático. |
| **Push** | **Sim** | Aprovação explícita **e** `.\scripts\check-coverage.ps1` ≥ 90%. |

O agente **nunca** faz `git push` por iniciativa própria.

### Formato do commit

```
tipo(cp-NNN): descrição curta em português
```

Tipos: `feat`, `fix`, `test`, `chore`, `docs`.

### Fluxo por checkpoint

1. Implementar escopo do CP
2. Validar (`dotnet test`, `npm run build` quando aplicável)
3. Atualizar histórico (seção 12)
4. **Commit local** — sem aguardar aprovação
5. Informar hash, resumo e % cobertura
6. **Push** somente após aprovação + cobertura OK

```powershell
.\scripts\check-coverage.ps1   # exit 0 obrigatório
git push -u origin HEAD        # só após OK + aprovação
```

### Handoff Vision → Scotty/Shuri

Revisão **não** implementa fixes complexos. Devolver ao responsável com severidade, arquivos e teste sugerido. Registrar na [seção 14](#14-registro-de-aprendizado).

---

## 12. Histórico de checkpoints

| CP | Data | Resumo |
|----|------|--------|
| CP-000 | 2026-06-05 | Scaffold monorepo, usuários demo, feature flags, Docker |
| CP-001 | 2026-06-05 | Reset senha demo |
| CP-002 | 2026-06-05 | Chamados: criar, status, filtros UI/API |
| CP-003 | 2026-06-05 | Relatório métricas, soft delete usuários |
| CP-004 | 2026-06-05 | Testes integração + unitários |
| CP-005 | 2026-06-05 | EF Core Migrations InitialCreate |
| CP-006 | 2026-06-05 | MailKit SMTP + fallback log |
| CP-007 | 2026-06-05 | CRUD usuários admin |
| CP-008 | 2026-06-05 | Editar chamado, assignee, upload anexo UI |
| CP-009 | 2026-06-05 | Relatório PDF QuestPDF |
| CP-010 | 2026-06-05 | Testes finais, middleware 403 |
| CP-011 | 2026-06-05 | Logs console-only + request logging |
| CP-012 | 2026-06-05 | Gate push 90% cobertura, check-coverage.ps1 |
| CP-013 | 2026-06-05 | Fixes Vision: SLA, anexos, auth comentários, dashboard |
| CP-014 | 2026-06-05 | Diretriz agentes handoff Vision→Scotty |
| CP-015 | 2026-06-05 | SLA unificado, dashboard correto, start-local |
| CP-016 | 2026-06-05 | Commits sem aprovação; push com aprovação |
| CP-017 | 2026-06-05 | Relatórios por perfil + CNPJ/documento |
| CP-018 | 2026-06-05 | Equipe controle-estoque no repositório |

---

## 13. Agentes de IA (pipeline)

Diretriz completa para Cursor: [`.cursor/rules/agentes-pipeline.mdc`](.cursor/rules/agentes-pipeline.mdc)

| # | Agente | Função |
|---|--------|--------|
| 1 | Sirigueijo | Orçamento |
| 2 | JARVIS | Spec técnica |
| 3 | Edna | UX/UI |
| 4 | **Scotty** | Backend, testes, entrega |
| 5 | **Shuri** | Frontend |
| 6 | **Vision** | Revisão (não implementa fixes complexos) |

**Regras-chave:**

- **Vision** revisa; **Scotty/Shuri** corrigem e registram aprendizado (seção 14).
- Cobertura: piso **90%**, meta **100%** linhas passíveis.
- **Commit** em todo CP sem aprovação; **push** só com aprovação + `check-coverage.ps1` OK.

---

## 14. Registro de aprendizado

Entradas pós-revisão Vision — formato: erro → causa → regra → teste.

### 2026-06-05 — SLA: contrato API estável entre front e back

- **Erro:** Frontend enviava `{ priority, responseHours, resolutionHours }`; backend aceitava só `{ priority, hours }` e retornava `204`.
- **Causa:** Contratos duplicados (`/api/v1/sla` e `/api/v1/settings/sla`).
- **Regra:** Endpoints consumidos pelo frontend devem aceitar payload da UI e devolver JSON quando a tela depende do retorno.
- **Teste:** `Sla_settings_put_accepts_frontend_payload_and_returns_updated_list`

### 2026-06-05 — SLA UI: um campo quando o domínio tem um valor

- **Erro:** Colunas resposta/resolução com defaults 8/24; backend rejeitava com 400.
- **Causa:** UI com dois prazos; domínio persiste apenas `Hours`.
- **Regra:** UI reflete o domínio; normalizar no backend (`Max`) se payload legado tiver dois campos.
- **Teste:** `Sla_settings_put_uses_max_when_response_and_resolution_differ`

### 2026-06-05 — Dashboard: métricas sem double counting

- **Erro:** `openTickets` incluía InProgress; `resolvedThisMonth` contava todo histórico.
- **Causa:** Agregação incorreta.
- **Regra:** `open` = Open; em andamento = InAnalysis + InProgress; resolvidos no mês = filtro por `ClosedAt`/`ResolvedAt`.
- **Teste:** `GetAsync_counts_open_in_analysis_and_in_progress_separately`

### 2026-06-05 — Endpoints duplicados confundem contrato

- **Erro:** `/api/v1/sla` e `/api/v1/settings/sla` coexistiam.
- **Regra:** Um endpoint canônico por recurso; remover duplicatas.
- **Teste:** Integração usa apenas `/api/v1/settings/sla`

### 2026-06-05 — Anexos: nunca confiar no nome do arquivo

- **Erro:** Path traversal via `file.FileName`.
- **Regra:** `Path.GetFileName`, nome único em disco, original só para exibição.
- **Teste:** `Attachment_upload_sanitizes_storage_path_and_keeps_original_name`

### 2026-06-05 — Auth: validar acesso antes de mutação

- **Erro:** Comentário persistido antes da checagem de acesso.
- **Regra:** Checar permissão antes de qualquer `SaveChanges` em chamado.
- **Teste:** `Comment_on_foreign_ticket_returns_not_found_or_forbidden_and_does_not_persist`

---

## 15. Equipe

Mesma equipe do [controle-estoque](https://github.com/Yuri-Correa/controle-estoque).

| Pessoa | GitHub | Papel |
|--------|--------|-------|
| Yuri Correa | [@Yuri-Correa](https://github.com/Yuri-Correa) | Maintainer |
| Bill Kato | [@BILLKATO](https://github.com/BILLKATO) | Colaborador (write) |

Para solicitar acesso, abra uma issue ou contate o maintainer.

---

## 16. Licença

Projeto de demonstração / portfólio — uso conforme política do repositório.
