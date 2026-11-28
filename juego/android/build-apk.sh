#!/usr/bin/env bash
# Construye CELLBOUND.apk (Android 5.0+) a partir de los mismos archivos del juego web.
# Requisitos (Ubuntu/Debian):  sudo apt install aapt apksigner zipalign android-sdk-platform-23 dalvik-exchange openjdk-17-jdk
# Uso:  bash android/build-apk.sh        → android/build/CELLBOUND.apk
set -euo pipefail
cd "$(dirname "$0")"
ROOT=..
SDK=${ANDROID_SDK:-/usr/lib/android-sdk}
PLATFORM=$(ls -d "$SDK"/platforms/android-* | sort -V | tail -1)/android.jar
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
OUT=build
KS=${CELLBOUND_KEYSTORE:-cellbound-release.keystore}
KS_PASS=${CELLBOUND_KS_PASS:-cellbound2026}
VERSION=$(grep -o 'versionName="[^"]*"' AndroidManifest.xml | cut -d'"' -f2)

echo "▶ Preparando archivos del juego (versión $VERSION)"
rm -rf "$OUT"; mkdir -p "$OUT/assets/www" "$OUT/classes"
cp -r "$ROOT/index.html" "$ROOT/css" "$ROOT/js" "$ROOT/fonts" "$ROOT/icon.svg" "$ROOT/manifest.webmanifest" "$OUT/assets/www/"
# Sin internet: se quitan las fuentes remotas (el juego usa las incluidas en /fonts)
sed -i '/fonts.googleapis.com/d' "$OUT/assets/www/index.html"

# Compatibilidad con WebView antiguos (pantallas interactivas MAXHUB, OneScreen, tabletas con Android 7–10 sin
# actualizar): todo el JavaScript se traduce a una versión que entiende Chrome 55 y luego se comprueba.
TOOLS=${TOOLS:-$(cd ../.. && pwd)/tools}
ESB=${ESBUILD:-$(command -v esbuild || echo "$TOOLS/node_modules/.bin/esbuild")}
if [ -x "$ESB" ]; then
  echo "▶ Traduciendo JavaScript para WebView antiguos (Chrome 55+)"
  for f in $(find "$OUT/assets/www/js" -name '*.js'); do "$ESB" "$f" --target=chrome55 --log-level=error --charset=utf8 --outfile="$f" --allow-overwrite; done
  if [ -d "$TOOLS/node_modules/acorn" ]; then
    NODE_PATH="$TOOLS/node_modules" node -e '
      const acorn = require("acorn"), fs = require("fs"), path = require("path"); let bad = 0;
      const walk = (d) => fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) return walk(p); if (!p.endsWith(".js")) return;
        try { acorn.parse(fs.readFileSync(p, "utf8"), { ecmaVersion: 2017, sourceType: "script" }); } catch (e) { bad++; console.error("  ✘ " + p + ": " + e.message); } });
      walk(process.argv[1]); if (bad) { console.error("Hay sintaxis que un WebView antiguo no entiende"); process.exit(1); } console.log("  ✔ Sintaxis compatible con Chrome 55 (ES2017)");' "$OUT/assets/www/js"
  fi
else
  echo "⚠ esbuild no está instalado (npm i -g esbuild): el APK solo funcionará en WebView modernos (Chrome 80+)"
fi

echo "▶ Compilando Java"
javac --release 8 -nowarn -Xlint:-options -cp "$PLATFORM" -d "$OUT/classes" src/com/cellbound/game/*.java

echo "▶ Convirtiendo a DEX"
"$BT/dx" --dex --min-sdk-version=21 --output="$OUT/classes.dex" "$OUT/classes"

echo "▶ Empaquetando recursos y assets"
aapt package -f -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$PLATFORM" -F "$OUT/unsigned.apk" -0 arsc
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)

echo "▶ Alineando"
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f "$KS" ]; then
  echo "▶ Creando llave de firma $KS (guárdala: las actualizaciones deben firmarse con la misma)"
  keytool -genkeypair -keystore "$KS" -storetype PKCS12 -storepass "$KS_PASS" -keypass "$KS_PASS" -alias cellbound \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=CELLBOUND, OU=Games, O=CELLBOUND, C=EC" >/dev/null 2>&1
fi

echo "▶ Firmando (esquemas v1 + v2 + v3)"
apksigner sign --ks "$KS" --ks-pass "pass:$KS_PASS" --ks-key-alias cellbound --min-sdk-version 21 --out "$OUT/CELLBOUND.apk" "$OUT/aligned.apk"
apksigner verify --verbose "$OUT/CELLBOUND.apk" | head -6
rm -f "$OUT/unsigned.apk" "$OUT/aligned.apk" "$OUT/CELLBOUND.apk.idsig"
ls -lh "$OUT/CELLBOUND.apk"
