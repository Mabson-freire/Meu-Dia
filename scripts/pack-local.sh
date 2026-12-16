#!/bin/sh
# Gera o pacote "Meu Dia Local" (app + iniciadores) em dist/Meu-Dia-Local-v<versão>.zip
# Requer: node e zip (no Windows, use o Git Bash).
set -e
cd "$(dirname "$0")/.."
V=$(node -p "require('./package.json').version")
NAME="Meu-Dia-Local-v$V"
OUT="dist/$NAME"
rm -rf "dist/$NAME" "dist/$NAME.zip"
mkdir -p "$OUT/Meu-Dia-Local"
cp -R app/. "$OUT/Meu-Dia-Local/"
cp -R launchers/. "$OUT/Meu-Dia-Local/"
chmod +x "$OUT/Meu-Dia-Local/iniciar-meu-dia.sh" "$OUT/Meu-Dia-Local/Iniciar-Meu-Dia.command"
(cd dist && zip -qr "$NAME.zip" "$NAME")
echo "Gerado: dist/$NAME.zip"
