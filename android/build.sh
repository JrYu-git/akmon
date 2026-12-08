#!/bin/bash
# 砺石 · 重新打包脚本（本机 ARM64 proot 环境）
set -e
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64
export ANDROID_HOME=/root/android-sdk
export ANDROID_SDK_ROOT=/root/android-sdk
GRADLE=${GRADLE:-/root/gradle-8.7/bin/gradle}
# ARM64 的 proot 里必须用 Debian 的 aapt2（Google 只发 x86_64 版）；x86_64 机器不用加这个参数
EXTRA=""
if [ "$(uname -m)" = "aarch64" ]; then
  EXTRA="-Pandroid.aapt2FromMavenOverride=/usr/bin/aapt2"
fi
"$GRADLE" --no-daemon $EXTRA assembleDebug
ls -lh app/build/outputs/apk/debug/app-debug.apk
