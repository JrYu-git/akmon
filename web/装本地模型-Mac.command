#!/bin/bash
# ============================================================
#  本地 AI 老师 —— 双击运行
#
#  装 Ollama + 一个 C 语言小模型，全程在你自己的电脑上跑：
#  不花钱、不联网、代码不出本机。
#
#  这个脚本只做三件事：
#    1. 检查有没有 Ollama（没有就帮你打开下载页）
#    2. 启动它，并且允许浏览器访问
#    3. 下载一个模型（会问你选大的还是小的）
#  不装任何别的东西，不改系统设置。
# ============================================================

set -u
cd "$(dirname "$0")" || exit 1

say() { printf '%s\n' "$*"; }
pause() {
  if [ -t 0 ]; then
    printf '\n按回车关闭…'
    read -r _ || true
  fi
}

cat <<'TXT'
==========================================================
 本地 AI 老师（Ollama）

 好处：不花钱、不联网、代码不出你这台电脑。
 代价：第一次要下载一个模型（1GB 或 4.7GB），
       回答比在线模型慢一点，聪明程度也差一些。

 想用在线模型（DeepSeek 等）就不需要这个脚本，
 直接在界面里填密钥即可。
==========================================================
TXT

read -r -p "开始吗？(y/N) " ans
case "$ans" in
  y|Y) ;;
  *) say "已取消。"; exit 0 ;;
esac

# ---------- 1. 有没有 Ollama ----------
if ! command -v ollama >/dev/null 2>&1; then
  say ""
  say "这台机器上还没有 Ollama。"
  say "我已经帮你打开下载页：把 .dmg 里的 Ollama 拖进「应用程序」，"
  say "装好之后再双击一次这个脚本就行。"
  open "https://ollama.com/download/mac" >/dev/null 2>&1 || true
  pause
  exit 1
fi

# ---------- 2. 选模型 ----------
say ""
say "选一个模型："
say "  1) qwen2.5-coder:7b    聪明一些，约 4.7 GB，需要 8GB 以上内存"
say "  2) qwen2.5-coder:1.5b  快、省地方，约 1 GB，答得糙一点"
read -r -p "选哪个？[1/2，默认 1] " pick
if [ "${pick:-1}" = "2" ]; then
  MODEL="qwen2.5-coder:1.5b"
else
  MODEL="qwen2.5-coder:7b"
fi

# ---------- 3. 服务有没有在跑 ----------
running=no
if curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  running=yes
fi

if [ "$running" = "no" ]; then
  say ""
  say "启动 Ollama（带跨域开关，否则浏览器连不上）…"
  OLLAMA_ORIGINS='*' nohup ollama serve >"${TMPDIR:-/tmp}/ollama-ccourse.log" 2>&1 &
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    sleep 1
    if curl -s -m 1 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
      running=yes
      break
    fi
  done
  if [ "$running" = "no" ]; then
    say "启动好像没成功。看看日志：${TMPDIR:-/tmp}/ollama-ccourse.log"
    say "也可以自己开一个终端跑：OLLAMA_ORIGINS='*' ollama serve"
  fi
else
  say ""
  say "Ollama 已经在跑了。"
  say "如果界面里点「测试连接」报连不上，说明它启动时没开跨域："
  say "  退出 Ollama（菜单栏图标 → Quit），再双击一次这个脚本。"
fi

# ---------- 4. 下载模型 ----------
say ""
say "开始下载 ${MODEL}（第一次比较久，看网速；中断了重跑一次会接着下）"
say ""
if ! ollama pull "$MODEL"; then
  say ""
  say "下载失败了。检查网络，或者换个小的（重跑选 2）。"
  pause
  exit 1
fi

# ---------- 5. 告诉你怎么填 ----------
say ""
say "=========================================================="
say " 好了。回到界面里，「问老师」→ ⚙ → 服务商选「本地 Ollama」"
say ""
say "   接口地址：http://127.0.0.1:11434/v1"
say "   模型名：  $MODEL"
say "   密钥：    随便填（本地不需要）"
say ""
say " 然后点「测试连接」，连上了就保存。"
say "=========================================================="
say ""
save_ans=""
read -r -p "现在就打开界面？(y/N) " save_ans || true
case "$save_ans" in
  y|Y) open "index.html" ;;
  *) say "好，需要时双击 index.html。" ;;
esac
pause
