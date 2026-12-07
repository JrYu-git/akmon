#!/usr/bin/env bash
# 编译并运行一个 .c 文件
# 用法: ./工具/run.sh lessons/01-hello/hello.c
set -u

if [ $# -lt 1 ]; then
  echo "用法: ./工具/run.sh 路径/文件.c"
  exit 1
fi

src="$1"
if [ ! -f "$src" ]; then
  echo "找不到文件: $src"
  exit 1
fi

abs="$(cd "$(dirname "$src")" && pwd)/$(basename "$src")"
out="/tmp/cc-$$-$(basename "${src%.c}")"

# -std=c89   按 VC2010 的语言标准来
# -Wall -Wextra  警告全开（警告就是潜在的 bug）
clang -std=c89 -Wall -Wextra -g -o "$out" "$abs"
status=$?

if [ $status -ne 0 ]; then
  echo
  echo "===== 编译失败，看上面第一条 error ====="
  exit $status
fi

echo "[编译通过]"
echo "----- 运行结果 -----"
"$out"
rc=$?
echo "--------------------"
echo "[退出码 ${rc}]"
echo "（可执行文件: ${out}）"
exit $rc
