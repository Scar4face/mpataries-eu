#!/bin/bash
# Χτίζει και υπογράφει το APK. Χρειάζεται JDK 11+, aapt2, android.jar (API 34), dx και apksig.
set -e
cd "$(dirname "$0")/.."; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
T=${TOOLS:-/home/claude/tools}; J=$T/android-34_android.jar; W=/tmp/apkbuild; rm -rf $W; mkdir -p $W/gen $W/cls $W/tool
node build/make-seed.js | head -1
node cloud/site.js $W/site; mkdir -p $W/assets; for f in $W/site/*; do case "$f" in *sw.js|*update.json|*icon-512.png|*icon-mask.png) ;; *) cp "$f" $W/assets/;; esac; done
$T/linux_aapt2_64 compile --dir res -o $W/res.zip
$T/linux_aapt2_64 link -o $W/base.apk -I $J --manifest AndroidManifest.xml -A $W/assets --java $W/gen --min-sdk-version 26 --target-sdk-version 34 --auto-add-overlay $W/res.zip
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath $J -d $W/cls $(find java $W/gen -name '*.java') 2>&1 | grep -v "warning\|^Note" || true
java -cp $T/out/dx com.android.dx.command.Main --dex --min-sdk-version=26 --output=$W/classes.dex $W/cls
python3 build/zipalign.py $W/base.apk $W/classes.dex $W/unsigned.apk
javac -nowarn -encoding UTF-8 -cp $T/out/apksig -d $W/tool build/tool/SignTool.java
java -cp $T/out/apksig:$W/tool SignTool $W/unsigned.apk ${1:-$W/MpatariesEU.apk} build/mpataries.p12 "$(cat build/mpataries.pass)"
