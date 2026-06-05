# UX — Tema claro suave e modo escuro

## Objetivo

Reduzir fadiga visual eliminando branco puro; oferecer tema escuro alternável com controle previsível.

## Tokens — tema claro (padrão)

| Token | Valor | Uso |
|-------|-------|-----|
| `--bg-page` | `#dfe6ef` | Fundo geral (cinza-azulado suave) |
| `--bg-surface` | `#eef2f7` | Cards, topbar, inputs |
| `--bg-muted` | `#e4eaf2` | Áreas secundárias |
| `--text-primary` | `#1a2332` | Títulos e corpo |
| `--text-secondary` | `#4a5d73` | Subtítulos |

Nunca `#ffffff` como fundo principal de página.

## Tokens — tema escuro (`data-theme="dark"`)

| Token | Valor | Uso |
|-------|-------|-----|
| `--bg-page` | `#121820` | Fundo geral |
| `--bg-surface` | `#1a2332` | Cards e topbar |
| `--bg-muted` | `#151d29` | Secundário |
| `--text-primary` | `#e7edf4` | Texto principal |
| `--text-secondary` | `#9aa8bc` | Texto secundário |

## Controle de tema

| Requisito | Implementação |
|-----------|---------------|
| Posição | Topbar autenticada: à **esquerda** das notificações/perfil (cluster direito) |
| Login | Canto superior direito fixo (`position: absolute`) |
| Persistência | `localStorage` chave `gc-theme` |
| Preferência sistema | Usada só na 1ª visita (sem valor salvo) |
| Acessibilidade | `aria-label` dinâmico: "Ativar tema escuro/claro" |
| Ícone | Lua (claro ativo) · Sol (escuro ativo) |
| FOUC | Script inline em `index.html` antes do bundle |

## Critérios de aceite

- [ ] Nenhuma área principal com branco `#fff` puro no tema claro
- [ ] Alternância instantânea sem recarregar
- [ ] Preferência mantida após logout/login
- [ ] Contraste WCAG AA em textos principais (ambos temas)

Implementação: `ThemeContext`, `ThemeToggle`, `index.css`, `Layout.tsx`, páginas auth.
