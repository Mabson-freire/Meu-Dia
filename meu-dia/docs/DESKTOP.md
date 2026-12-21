# Aplicativo de Windows (Electron)

O aplicativo abre a pasta `app/` dentro de uma janela do Electron, pelo endereço `app://meudia/`.
O código do app web é o mesmo; o que muda fica em `desktop/` (processo principal e ponte).

## Como funciona
- `desktop/main.js`: janela principal, janela de captura, bandeja, atalho global e instância única.
- `desktop/preload.js`: expõe `window.meuDiaDesktop` (`showMain`, `hideCapture`, `onCaptureShown`).
- O app web detecta o modo por duas constantes em `app/js/00-version.js`: `DESKTOP` (existe a ponte) e
  `CAPTURE_ONLY` (`?capture=1`, a janelinha da captura: só a caixa, sem alertas, timers nem `save()` ao fechar).
- As duas janelas dividem o mesmo `localStorage`. A captura relê os dados antes de gravar e a janela principal
  recarrega quando recebe o evento `storage`.

## Comandos
```
npm install
npm run desktop        # abre o app em modo desenvolvimento
npm run desktop:dir    # empacota sem instalador (pasta dist/win-unpacked) — só no Windows
npm run desktop:build  # instalador NSIS + versão portátil (dist/*.exe) — só no Windows
```
No GitHub: aba **Actions → Aplicativo de Windows → Run workflow** gera os `.exe` (artefato `Meu-Dia-Windows`).
Ao publicar uma tag `vX.Y.Z`, os `.exe` também vão para a release.

## Atalhos e bandeja
- `Ctrl+Espaço`: captura rápida (plano B: `Ctrl+Shift+Espaço`). `Esc` esconde a janelinha.
- Fechar a janela principal manda o app para a bandeja; para sair, use **Sair** no menu da bandeja.

## Dados
Ficam no perfil do Electron (`%APPDATA%\Meu Dia`), na origem `app://meudia`. Não são os mesmos dados do navegador nem
do servidor local: para migrar, use **Configurações → Exportar** lá e **Importar** aqui.

## Limitações conhecidas
- **Sem assinatura digital:** o Windows mostra o aviso de "editor desconhecido" (SmartScreen) na instalação.
- **Voz:** provavelmente dá erro `network` no Electron. Alternativa: ditado do Windows (`Win+H`).
- **Atualização automática:** não existe (o repositório é privado). Instale a versão nova por cima.
- Testes: `tests/desktop.test.js` roda o Electron de verdade (no Linux, com `xvfb-run -a npm test`). O `.exe`, o instalador,
  o ícone da bandeja e as notificações do Windows só podem ser conferidos no próprio Windows.
