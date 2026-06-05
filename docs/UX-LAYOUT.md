# UX — Layout responsivo e painel (Gestão de Chamados)

Documento de referência para implementação frontend.

## 1. Diagnóstico (layout atual)

| Problema | Impacto |
|----------|---------|
| Perfil expandido ocupa >50% da sidebar | Navegação principal comprimida no topo |
| Lista de recursos sempre visível | Ruído visual; usuário perde foco no trabalho |
| Breakpoint empilha sidebar acima do conteúdo | Perda de área útil em tablet |
| Títulos duplicados no painel admin | "Painel Administrador" + abas com mesmo rótulo |
| Status em inglês ("Open", "InProgress") | Quebra de consistência com UI em PT-BR |

## 2. Personas afetadas

- **Administrador:** alterna versões demo e consulta KPIs — precisa de nav sempre visível.
- **Atendente / Solicitante:** acesso rápido a chamados — sidebar não pode exigir scroll longo.

## 3. Arquitetura da informação (sidebar)

```
[Logo]
[Nav principal — scroll interno se necessário]
[Perfil recolhido — rodapé fixo]
  └─ expandido: meta + versão demo + accordion recursos + sair
```

Mobile/tablet: nav em **drawer**; perfil em **bottom sheet** separado do drawer.

## 4. Wireframes descritivos

### Desktop (≥1024px)

- Sidebar 260px fixa; nav com `flex:1` e scroll próprio.
- Perfil recolhido no rodapé; ao expandir, corpo com `max-height ~42vh` e scroll interno.
- Recursos em accordion fechado por padrão.
- Botões de versão demo em pills horizontais.

### Tablet / mobile (<1024px)

- Topbar: hamburger (esquerda) + título + avatar (direita).
- Drawer lateral para nav; backdrop fecha ao toque.
- Perfil abre como sheet inferior (até 85vh); backdrop fecha ao toque.
- `body` com `overflow: hidden` enquanto drawer/sheet abertos.

### Painel (dashboard)

- Header empilha em <768px; CTA "Ver chamados" largura total.
- KPIs em grid que **ocupa 100% da largura** (3 ou 4 colunas conforme breakpoints).
- **Sempre** exibir painéis secundários quando houver dados: por status, por prioridade, ações rápidas.
- Evitar `max-width` estreito que deixa faixa vazia à direita em desktop amplo.
- Área útil vertical: painéis em grid 1→2→3 colunas (768px / 1200px).

## 5. Design system (ajustes)

| Componente | Regra |
|------------|--------|
| Backdrop | `rgba(15,23,42,0.45)`, z-index 40 |
| Drawer | 280px max, slide from left |
| Profile sheet | border-radius 16px top, handle visual |
| Version pills | border-radius 999px, flex-wrap |
| Accordion | `aria-expanded`, chevron ▸/▾ |

## 6. Regras UX

- Perfil **fechado** ao carregar.
- Fechar drawer ao navegar.
- Fechar sheet ao clicar backdrop ou botão ✕.
- Troca de versão demo: feedback loading ("...") e erro inline.

## 7. Critérios de usabilidade

- Nav acessível sem rolar sidebar inteira (desktop).
- Conteúdo principal ≥85% da viewport em 375px.
- Contraste sidebar mantido (texto secundário ≥4.5:1 onde possível).
- Foco teclado nos toggles de menu e perfil.

## 8. Critérios de aceite visual

- [ ] Desktop: perfil expandido não empurra links de nav para fora da viewport.
- [ ] Mobile: sidebar não ocupa altura fixa acima do conteúdo.
- [ ] Accordion recursos fechado por padrão.
- [ ] Status do painel em português.
- [ ] Admin multi: abas substituem título redundante da seção.
- [ ] Desktop amplo: KPIs e painéis preenchem largura; sem “mar de branco” dominante.

Implementado em `Layout.tsx`, `Layout.module.css`, `DashboardPage.tsx`, `DashboardMetrics.tsx`, `index.css`.
