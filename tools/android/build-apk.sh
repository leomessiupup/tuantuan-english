#!/bin/bash
# 把网页版打包成安卓安装包 dist/tuantuan-english.apk (不需要 Android Studio / Gradle)
#
# 需要:
#   - JDK 17+      默认找 .toolchain/jdk (本项目自带下载的), 也可以自己设 JAVA_HOME
#   - Android SDK  默认 ~/Library/Android/sdk, 需要装有 build-tools 和 platforms (也可以设 ANDROID_HOME)
# 用法:  bash tools/android/build-apk.sh
#        DEBUG=1 bash tools/android/build-apk.sh   # 额外生成可远程调试的 dist/tuantuan-english-debug.apk
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
A="$ROOT/tools/android"
OUT="$ROOT/dist"
W="$ROOT/.toolchain/apk-build"

if [ -z "${JAVA_HOME:-}" ] && [ -x "$ROOT/.toolchain/jdk/Contents/Home/bin/javac" ]; then
  export JAVA_HOME="$ROOT/.toolchain/jdk/Contents/Home"
fi
[ -n "${JAVA_HOME:-}" ] || { echo "找不到 JDK: 请设置 JAVA_HOME"; exit 1; }
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
BT="$(ls -d "$SDK"/build-tools/* 2>/dev/null | sort -V | tail -1)"
PLAT="$(ls -d "$SDK"/platforms/android-* 2>/dev/null | sort -V | tail -1)"
[ -n "$BT" ] && [ -n "$PLAT" ] || { echo "找不到 Android SDK 的 build-tools / platforms: $SDK"; exit 1; }
JAR="$PLAT/android.jar"

rm -rf "$W" && mkdir -p "$W/res/mipmap-mdpi" "$W/res/mipmap-hdpi" "$W/res/mipmap-xhdpi" "$W/res/mipmap-xxhdpi" "$W/res/mipmap-xxxhdpi" "$W/assets/www" "$W/classes" "$W/dex" "$OUT"

echo "· 复制网页内容"
cp "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$W/assets/www/"
cp -R "$ROOT/css" "$ROOT/js" "$ROOT/icons" "$ROOT/audio" "$W/assets/www/"
rm -f "$W/assets/www/audio/.voices.json"

echo "· 图标"
cp -R "$A/res/values" "$W/res/"
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  d="${pair%%:*}"; px="${pair##*:}"
  sips -z "$px" "$px" "$ROOT/icons/icon-512.png" --out "$W/res/mipmap-$d/ic_launcher.png" > /dev/null
done

echo "· 资源"
"$BT/aapt2" compile --dir "$W/res" -o "$W/res.zip"
# -0: 音频本身已压缩, 不再压缩才能被播放器直接读取
NAME="tuantuan-english"; LINK_FLAGS=""
if [ -n "${DEBUG:-}" ]; then NAME="tuantuan-english-debug"; LINK_FLAGS="--debug-mode"; fi
"$BT/aapt2" link -o "$W/base.apk" -I "$JAR" --manifest "$A/AndroidManifest.xml" -A "$W/assets" -0 m4a -0 png $LINK_FLAGS "$W/res.zip"

echo "· 代码"
javac -nowarn -source 8 -target 8 -Xlint:-options -classpath "$JAR" -d "$W/classes" $(find "$A/src" -name '*.java')
"$BT/d8" --release --min-api 21 --lib "$JAR" --output "$W/dex" $(find "$W/classes" -name '*.class')
(cd "$W/dex" && zip -q -j "$W/base.apk" classes.dex)

echo "· 对齐与签名"
"$BT/zipalign" -f -p 4 "$W/base.apk" "$W/aligned.apk"
# 签名密钥: 第一次自动生成并保存在 tools/android/release.keystore (已被 .gitignore 忽略)。
# 请保管好它 —— 以后的新版本必须用同一把密钥签名, 才能覆盖安装而不丢学习记录。
KS="$A/release.keystore"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass tuantuan -keypass tuantuan -alias tuantuan \
    -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Tuantuan English, O=Family" > /dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:tuantuan --key-pass pass:tuantuan --ks-key-alias tuantuan \
  --v1-signing-enabled true --v2-signing-enabled true --out "$OUT/$NAME.apk" "$W/aligned.apk"
"$BT/apksigner" verify "$OUT/$NAME.apk"
rm -f "$OUT/$NAME.apk.idsig"
ls -lh "$OUT/$NAME.apk"
