/* Versão do app e formato dos dados salvos.
   APP_VERSION acompanha o package.json (use `npm run version:sync`).
   DATA_SCHEMA só sobe quando o formato dos dados mudar — e então é preciso
   incluir uma migração em MIGRATIONS (app/js/02-state.js). Ver docs/VERSIONAMENTO.md */
const APP_VERSION='2.2.0';
const DATA_SCHEMA=2;
/* Modo de execução. DESKTOP: dentro do aplicativo de Windows (Electron, ver desktop/preload.js).
   CAPTURE_ONLY: janela pequena da captura rápida global (?capture=1) — só a caixa, sem alertas nem timers. */
const DESKTOP=!!window.meuDiaDesktop;
const CAPTURE_ONLY=new URLSearchParams(location.search).get('capture')==='1';
