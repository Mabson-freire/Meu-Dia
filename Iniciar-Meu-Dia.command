#!/bin/sh
# Meu Dia - abre o app em http://localhost:8123
# (necessario para as notificacoes do sistema e para o microfone funcionarem bem)
cd "$(dirname "$0")" || exit 1
PORT=8123
URL="http://localhost:$PORT/Meu-Dia.html"
if [ ! -f Meu-Dia.html ]; then
  echo "Coloque este arquivo na mesma pasta do Meu-Dia.html"; printf "Tecle Enter para sair..."; read -r _; exit 1
fi
abrir() {
  sleep 1
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then open "$URL"
  else echo "Abra no navegador: $URL"; fi
}
echo "Meu Dia rodando em $URL"
echo "Deixe esta janela aberta enquanto usa o app. Feche-a para encerrar."
abrir &
if command -v python3 >/dev/null 2>&1; then exec python3 -m http.server "$PORT" --bind 127.0.0.1
elif command -v python >/dev/null 2>&1; then exec python -m http.server "$PORT" --bind 127.0.0.1
elif command -v php >/dev/null 2>&1; then exec php -S "127.0.0.1:$PORT"
elif command -v ruby >/dev/null 2>&1; then exec ruby -run -e httpd . -p "$PORT" -b 127.0.0.1
elif command -v node >/dev/null 2>&1; then
  exec node -e "const h=require('http'),f=require('fs'),p=require('path');h.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const fp=p.join(process.cwd(),u==='/'?'Meu-Dia.html':u);if(!fp.startsWith(process.cwd())){r.statusCode=403;return r.end()}f.readFile(fp,(e,d)=>{if(e){r.statusCode=404;return r.end('404')}r.setHeader('Content-Type',fp.endsWith('.html')?'text/html; charset=utf-8':'application/octet-stream');r.end(d)})}).listen($PORT,'127.0.0.1')"
else
  echo "Nao encontrei Python, PHP, Ruby nem Node neste computador. Instale o Python 3 (python.org) e tente de novo."
  printf "Tecle Enter para sair..."; read -r _
fi
