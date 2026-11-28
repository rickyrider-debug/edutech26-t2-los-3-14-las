#!/usr/bin/env bash
# Compila la versión de PC (Windows 64 bits) de CELLBOUND con Electron.
# Uso: cd pc && bash build-pc.sh      → deja build/CELLBOUND-PC-Windows-vX.zip
# Requiere Node.js y acceso a npm / GitHub (descarga Electron la primera vez).
set -e
cd "$(dirname "$0")"
VER=$(grep -o "CB.VERSION = '[^']*'" ../js/main.js | grep -o "[0-9][0-9.]*")
WORK=build/work; rm -rf build && mkdir -p "$WORK/app/www"
# el mismo juego de la web y del APK
cp -r ../index.html ../css ../fonts ../js ../icon.svg ../manifest.webmanifest "$WORK/app/www/"
cp main.js preload.js lan.js icon.png icon.ico "$WORK/app/"
sed "s/\"version\": \"[^\"]*\"/\"version\": \"$VER\"/" package.json > "$WORK/app/package.json"
cd "$WORK"
npm init -y >/dev/null 2>&1; npm install --no-audit --no-fund --silent @electron/packager@18 resedit@2
npx @electron/packager ./app CELLBOUND --platform=win32 --arch=x64 --electron-version=33.2.1 --out=dist --overwrite --asar --app-version="$VER"
cp ../../seticon.mjs . && node seticon.mjs dist/CELLBOUND-win32-x64/CELLBOUND.exe app/icon.ico "$VER"
cp ../../LEEME.txt dist/CELLBOUND-win32-x64/LEEME.txt
mv dist/CELLBOUND-win32-x64 "dist/CELLBOUND-PC-v$VER"
(cd dist && zip -qr9 "../../CELLBOUND-PC-Windows-v$VER.zip" "CELLBOUND-PC-v$VER")
cd ../.. && rm -rf "$WORK"
ls -la build/
