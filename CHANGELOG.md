# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/).
Escreva cada mudança na seção **[Não lançado]** conforme for fazendo; no release ela vira a versão nova.

## [Não lançado]

## [2.0.0] — 2026-12-15

Primeira versão do projeto organizado (código separado em arquivos, testes e versionamento).

### Adicionado
- Versão do app visível no rodapé e em ⚙️ Configurações.
- **Formato dos dados com versão** (`schema`) e migração automática; antes de migrar, uma cópia dos dados originais
  fica guardada (`meudia.v1.backup-schema<N>`). Backups exportados trazem `app`, `schema` e `exportedAt`;
  backups de versão mais nova são recusados com aviso.
- Botão para **editar o detalhamento** de tarefas já criadas (Ctrl+Enter salva, Esc cancela).
- Suíte de testes automáticos (`npm test`) e servidor de desenvolvimento (`npm run serve`).

### Corrigido
- Texto do campo da tarefa passava por baixo do botão do microfone.
- Cor do texto do campo da tarefa no tema escuro ficou ilegível (texto claro sobre fundo claro).

### Alterado
- O tema muda na hora ao escolher em Configurações (prévia); só é gravado ao clicar em Salvar.
- Código dividido em `app/index.html`, `app/css/styles.css` e `app/js/*.js` (sem mudança de comportamento).

## [1.9.0]
### Adicionado
- Adiar tarefas pendentes com escolha de quais e de para qual data (no fechamento do dia).
- Repetição de rotinas: a cada X dias, semanas ou meses.
- Campos da tarefa e do detalhamento em cor clara no tema escuro.

## [1.8.0]
### Adicionado
- Editar categorias (nome e cor).
- Período do dia na entrada rápida: manhã = 10:00, tarde = 15:00, noite = 18:00.
### Alterado
- Microfone continua ouvindo nas pausas (encerra após 6 s de silêncio ou 10 s sem fala).
- Tema claro sem a legenda "tons quentes".

## [1.7.0]
### Adicionado
- Calendário de tarefas agendadas (clique na data): pontos por prioridade, lista do mês/dia/próximas,
  opção de mostrar rotinas e ocultar concluídas.

## [1.6.0]
### Adicionado
- Ícone do app e do navegador, manifesto PWA e instalação como aplicativo.

## [1.5.0]
Base fornecida: tipo de demanda antes da tarefa, data abreviada, tema claro/escuro, categorias editáveis,
detalhamento, cartão de progresso e service worker para cliques nas notificações.

## [1.0 – 1.4]
Versões anteriores ao controle de versão: tarefas, prioridades, rotinas, atalhos de texto, lembretes e alertas
com som, notificações do sistema, entrada por voz, mascote, comemoração de dia zerado e revisão do dia.
