#!/usr/bin/env bash
# 用最严格的 C89 标准检查代码，提前抓出 VC2010 会报错的地方
# 用法: ./工具/vc2010-check.sh lessons/03-ops/ops.c
set -u

if [ $# -lt 1 ]; then
  echo "用法: ./工具/vc2010-check.sh 路径/文件.c"
  exit 1
fi

src="$1"
if [ ! -f "$src" ]; then
  echo "找不到文件: $src"
  exit 1
fi

abs="$(cd "$(dirname "$src")" && pwd)/$(basename "$src")"

echo "===== 严格 C89 检查 (模拟 VC2010 的语言限制) ====="
clang -std=c89 -pedantic -Wall -Wextra -fsyntax-only "$abs" 2>&1 | tee /tmp/vc-check.log
if [ -s /tmp/vc-check.log ]; then
  echo
  echo "===== 上面每一条都可能让 VC2010 报错或警告 ====="
  echo "对照 vc2010/03-VC2010的C语言限制清单.md 改。"
  exit 1
fi

echo "干净。这份代码在 VC2010 里也应该能编过。"
