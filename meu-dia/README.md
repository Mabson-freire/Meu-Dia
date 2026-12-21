# Meu Dia

Organizador de tarefas do dia para quem lida com **rotinas fixas e imprevistos**: prioridades, cronômetro,
lembretes, alertas de atraso, rotinas com repetição, calendário, entrada por voz e um mascote que reage ao seu dia.
Funciona 100% no aparelho do usuário (os dados ficam no navegador/app, sem servidor).

Versão atual: **2.1.0** — veja o [CHANGELOG](CHANGELOG.md).

## Estrutura

```
app/                  tudo o que é distribuído (web, Windows, Android...)
  index.html          página principal
  css/styles.css      estilos (temas escuro/claro por variáveis CSS)
  js/00-…18-*.js      código em ordem de carga (scripts clássicos, não módulos)
  sw.js               service worker (cliques nas notificações)
  manifest.webmanifest, icons/   instalação como aplicativo (PWA)
launchers/            iniciadores do pacote "Meu Dia Local" (servidor local em http://localhost:8123)
scripts/              serve.js (servidor de desenvolvimento), sync-version.js, pack-local.sh
tests/                testes automáticos (Playwright + node:test)
docs/                 versionamento, roteiro, como publicar no GitHub
```

Os arquivos de `app/js` são carregados na ordem do número e compartilham as mesmas variáveis globais
(por isso não são módulos: assim o app ainda abre com duplo clique, direto do disco).

| Arquivo | Conteúdo |
|---|---|
| `00-version` | `APP_VERSION` e `DATA_SCHEMA` |
| `01-core` | constantes, categorias padrão, utilitários de data/texto |
| `02-state` | estado salvo (`localStorage`), migração de dados, `day()` |
| `03-routines-engine` | regra de repetição das rotinas (`routineOn`) |
| `04-tasks` | cronômetro e ordenação |
| `05-quick-entry` | leitura dos atalhos (`parseQuick`) e criação de tarefas |
| `06-alerts` | relógio, atrasos e estouro de tempo |
| `07-sounds` | sons gerados no navegador |
| `08-notifications` | avisos na tela e notificações do sistema |
| `09-voice` | entrada por voz e diagnóstico do microfone |
| `10-mascot` | mascote, humor e comemoração |
| `11-render` | desenho das tarefas e da tela, relógio por segundo |
| `12-actions` | cliques nas tarefas, adiar tarefas |
| `13-navigation` | navegação entre dias e atalhos de teclado |
| `14-routines-ui` | tela de rotinas |
| `15-settings` | configurações, categorias, backup |
| `16-calendar` | calendário de tarefas agendadas |
| `17-capture` | captura rápida (Ctrl+Espaço) |
| `18-main` | aviso rápido (toast) e inicialização |

## Rodar e testar

Requer [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install                      # instala o Playwright (só para os testes)
npx playwright install chromium  # baixa o navegador dos testes (uma vez)
npm test                         # roda os testes (≈ 35 s)
npm run serve                    # abre o app em http://localhost:8123
```

Também dá para abrir `app/index.html` direto no navegador (algumas funções, como notificações do sistema,
só funcionam por `http://localhost`).

## Gerar o pacote "Meu Dia Local"

```bash
npm run pack:local   # gera dist/Meu-Dia-Local-v<versão>.zip (app + iniciadores)
```

## Versionar

Leia [docs/VERSIONAMENTO.md](docs/VERSIONAMENTO.md) antes de mudar qualquer coisa.
Roteiro do projeto (Windows, web, Android): [docs/ROADMAP.md](docs/ROADMAP.md).
Como subir para o GitHub: [docs/PUBLICAR-NO-GITHUB.md](docs/PUBLICAR-NO-GITHUB.md).

## Licença

Ainda não definida (código fechado por enquanto). Decidir antes de publicar em lojas.
