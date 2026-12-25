#!/bin/sh
# Builds the page and the app, checks the signature, and copies the results to a folder: ./release.sh 1.3 out-dir
set -e
cd "$(dirname "$0")"; here=$PWD; v=$1; out=$2
(cd web && node tools/check-text.mjs && node build.mjs)
cd android; ANDROID_HOME=${ANDROID_HOME:-$HOME/android-sdk} gradle -PappVersion="$v" assembleRelease lintRelease -q 2>&1 | grep -v "Picked up\|HTML report" || true
apk=app/build/outputs/apk/release/app-release.apk
grep -q "\"versionName\": \"$v\"" app/build/outputs/apk/release/output-metadata.json
"$(ls -d ${ANDROID_HOME:-$HOME/android-sdk}/build-tools/* | tail -1)/apksigner" verify --print-certs $apk 2>/dev/null | grep SHA-256
unzip -p $apk assets/index.html | cmp - "$here/web/dist/index.html" && echo "app contains this build"
mkdir -p "$out"; cp $apk "$out/TourBus-$v.apk"
cd "$here/.."; rm -f /tmp/hb.zip; zip -qr /tmp/hb.zip "$(basename "$here")" -x '*/.git/*' '*/node_modules/*' '*/build/*' '*/.gradle/*' '*/dist/*' '*/local.properties'; cp /tmp/hb.zip "$out/tour-bus-source.zip"; ls -la "$out"
