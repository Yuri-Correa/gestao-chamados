# Entrega — Gestão de Chamados (100%)

**Versão:** Completo (demo produção) · **Data:** 2026-06-05

## Checklist funcional

| Requisito | Status |
|-----------|--------|
| Login JWT + 9 usuários demo (3 cenários) | ✅ |
| Feature flags por cenário (Essencial/Recomendado/Completo) | ✅ |
| CRUD chamados (criar, editar, status, filtros) | ✅ |
| Comentários e histórico | ✅ |
| Notificações in-app | ✅ |
| E-mail SMTP (MailKit) + fallback log | ✅ |
| Recuperação de senha por e-mail | ✅ |
| Anexos (upload API + UI) | ✅ |
| SLA configurável + badges atraso | ✅ |
| Relatório PDF (QuestPDF) | ✅ |
| Dashboard por perfil | ✅ |
| LGPD consentimento | ✅ |
| Admin usuários (listar, criar, editar, soft delete) | ✅ |
| Atribuição manual (assignee) | ✅ |
| EF Core Migrations | ✅ |
| Docker Compose | ✅ |
| Testes (unit + integração) | ✅ |
| Documentação (README, COMO-TESTAR) | ✅ |

## Checkpoints Git

| CP | Descrição |
|----|-----------|
| CP-000 | Scaffold |
| CP-001 | Reset senha |
| CP-002 | Chamados UI/API |
| CP-003 | Relatórios + docs |
| CP-004 | Testes + cobertura |
| CP-005 | Migrations |
| CP-006 | SMTP |
| CP-007 | CRUD usuários |
| CP-008 | Editar chamado + anexos UI |
| CP-009 | QuestPDF |
| CP-010 | Testes finais + entrega |

## Como validar

```bash
docker compose up --build
dotnet test
```

Ver [COMO-TESTAR.txt](../COMO-TESTAR.txt) para roteiro completo.

## Login demo

Senha: `Demo@123` · Admin completo: `admin.completo@demo.local`
