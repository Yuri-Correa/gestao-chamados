# Gestão de Chamados

Sistema web de abertura e gerenciamento de chamados técnicos — **versão Completa**, com **9 usuários demo** que simulam os três cenários comerciais (Essencial, Recomendado e Completo) via nível de visualização e permissões.

## Stack

- .NET 8 · PostgreSQL 16 · React 18 · Docker Compose

## Subir com Docker

```bash
docker compose up --build
```

- **Frontend:** http://localhost:8080  
- **API / Swagger:** http://localhost:5000/swagger  

## Desenvolvimento local

### API

```bash
docker compose up postgres -d
cd src/GestaoChamados.Api
dotnet run
```

API em http://localhost:5000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend em http://localhost:5173 (proxy `/api` → :5000)

## Usuários demo

Senha de todos: **`Demo@123`**

| Cenário | O que simula | E-mail (admin · atendente · solicitante) |
|---------|----------------|------------------------------------------|
| **Essencial** | Painel único, sem notificações, PDF, anexos, SLA ou LGPD | `admin.essencial@demo.local` · `atendente.essencial@demo.local` · `solicitante.essencial@demo.local` |
| **Recomendado** | Painéis por perfil, notificações in-app, PDF | `admin.recomendado@demo.local` · `atendente.recomendado@demo.local` · `solicitante.recomendado@demo.local` |
| **Completo** | Tudo: e-mail (log), anexos, SLA configurável, LGPD | `admin.completo@demo.local` · `atendente.completo@demo.local` · `solicitante.completo@demo.local` |

Na tela de login, use os atalhos agrupados por cenário para entrar rapidamente.

### Como funciona a simulação

Cada usuário possui um `DemoScenario` (Essencial / Recomendado / Completo). O backend e o frontend aplicam **feature flags** derivadas desse cenário:

- menus e páginas ocultas (ex.: Essencial não vê Notificações nem Relatórios)
- API retorna `403` para recursos bloqueados (ex.: anexos só no Completo)
- badges de atraso (SLA) só no Completo

O **código é único** (versão Completa); os cenários Essencial e Recomendado são **demonstrações de visibilidade**, não builds separados.

## Testes

```bash
dotnet test
```

Guia passo a passo: **[COMO-TESTAR.txt](./COMO-TESTAR.txt)**

Cobertura (demo):

```powershell
.\scripts\run-coverage.ps1
```

Detalhes em [docs/COVERAGE.md](./docs/COVERAGE.md).

**Push:** exige aprovação manual **e** `.\scripts\check-coverage.ps1` ≥ 90% (ver [CHECKPOINTS-PROTOCOLO.md](./docs/CHECKPOINTS-PROTOCOLO.md)).

Entrega completa: [docs/ENTREGA.md](./docs/ENTREGA.md).

## Migrations (PostgreSQL)

A API aplica migrations automaticamente na subida (`MigrateAsync`). Para desenvolvimento:

```powershell
docker compose up postgres -d
.\scripts\update-database.ps1
```

Criar nova migration após alterar entidades:

```powershell
.\scripts\add-migration.ps1 -Name NomeDaMigration
```

## E-mail (SMTP)

Por padrão (`Smtp:Host` vazio) os e-mails são **registrados no log** — ideal para demo.

Para produção, preencha em `appsettings.json` ou variáveis de ambiente (`Smtp__Host`, `Smtp__User`, etc.). Notificações do cenário **Completo** e recuperação de senha usam o mesmo serviço (MailKit). Falha no SMTP cai back para log sem derrubar a API.

## Monitoramento (portfólio / demo)

Logs **somente no console** — sem arquivo, sem serviço externo. Ideal para demonstrar o sistema localmente ou em vídeo de portfólio.

**O que aparece no log**

- Requisições HTTP (`GET /api/v1/tickets → 200`)
- E-mails simulados (quando SMTP não está configurado)
- Reset de senha com link
- Erros SMTP e acessos bloqueados por feature flag (`403`)

**Como acompanhar**

```bash
# Docker — terminal onde rodou compose, ou em outra aba:
docker compose logs -f api

# Desenvolvimento local (dotnet run):
# saída direto no terminal da API
```

## Equipe

Mesma equipe do [controle-estoque](https://github.com/Yuri-Correa/controle-estoque). Detalhes em [CONTRIBUTORS.md](./CONTRIBUTORS.md).

| GitHub | Acesso |
|--------|--------|
| [@Yuri-Correa](https://github.com/Yuri-Correa) | Admin |
| [@BILLKATO](https://github.com/BILLKATO) | Write |

## Licença

Uso interno / projeto demo.
