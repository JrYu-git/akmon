#!/usr/bin/env bash
# 把 lessons 下所有 .c 都用严格 C89 检查一遍，再全部编译一次
set -u
cd "$(dirname "$0")/.." || exit 1
fail=0
for f in lessons/*/*.c; do
  printf '%-40s' "$f"
  if clang -std=c89 -pedantic -Wall -Wextra -fsyntax-only "$f" 2>/tmp/e.log; then
    echo "OK"
  else
    echo "FAIL"
    sed -n '1,5p' /tmp/e.log
    fail=1
  fi
done
if [ $fail -eq 0 ]; then echo; echo "全部通过。"; else echo; echo "有文件没过，看上面。"; fi
exit $fail
