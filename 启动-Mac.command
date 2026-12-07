#!/bin/bash
# ============================================================
#  砺石 · C 语言修行台 —— macOS 启动器
#  双击运行：起本地服务 + 打开浏览器
#  （第一次双击如果提示"无法打开"，右键 → 打开）
# ============================================================
cd "$(dirname "$0")" || exit 1

echo ""
echo "  砺石 · C 语言修行台"

if command -v python3 >/dev/null 2>&1; then
  echo "  正在启动本地服务 ..."
  ( sleep 1.5; open "http://127.0.0.1:8765/index.html" ) &
  python3 "web/本地代理.py"
  exit $?
fi

echo "  没找到 python3，直接打开网页版（除「问老师」外都能用）。"
open "web/index.html"
echo ""
echo "  想用「问老师」：先装 Python 3（macOS 一般自带 python3），"
echo "  或者打开 https://www.python.org/downloads/ 装一个。"
read -r -p "  按回车关闭…" _
exit 1
