/* Versão do app e formato dos dados salvos.
   APP_VERSION acompanha o package.json (use `npm run version:sync`).
   DATA_SCHEMA só sobe quando o formato dos dados mudar — e então é preciso
   incluir uma migração em MIGRATIONS (app/js/02-state.js). Ver docs/VERSIONAMENTO.md */
const APP_VERSION='2.0.0';
const DATA_SCHEMA=2;
