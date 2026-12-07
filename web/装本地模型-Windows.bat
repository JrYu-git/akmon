@echo off
rem ============================================================
rem  装本地模型（Windows）—— 不花钱、不联网的 AI 老师
rem  只做三件事：检查 Ollama、启动它、下载一个模型
rem ============================================================
setlocal enabledelayedexpansion
chcp 65001 >nul
cd /d "%~dp0"

echo ==========================================================
echo  本地 AI 老师（Ollama）
echo.
echo  好处：不花钱、不联网、代码不出这台电脑。
echo  代价：第一次要下载 1GB 或 4.7GB 的模型。
echo.
echo  想用在线模型（DeepSeek 等）就不用跑这个，
echo  直接在界面里填密钥即可。
echo ==========================================================
echo.

where ollama >nul 2>nul
if errorlevel 1 goto NOOLLAMA

echo 选一个模型：
echo   1) qwen2.5-coder:7b    聪明一些，约 4.7 GB，需要 8GB 以上内存
echo   2) qwen2.5-coder:1.5b  快、省地方，约 1 GB
set /p PICK=选哪个？[1/2，默认 1] 
if "%PICK%"=="2" (set "MODEL=qwen2.5-coder:1.5b") else (set "MODEL=qwen2.5-coder:7b")

rem 服务在不在跑
curl -s -m 2 http://127.0.0.1:11434/api/tags >nul 2>nul
if errorlevel 1 (
    echo.
    echo 启动 Ollama（带跨域开关，不然浏览器连不上）...
    start "Ollama 服务" cmd /c "set OLLAMA_ORIGINS=* && ollama serve"
    timeout /t 5 /nobreak >nul
) else (
    echo.
    echo Ollama 已经在跑了。
    echo 如果界面里点「测试连接」报连不上，说明它启动时没开跨域：
    echo 菜单栏图标 -^> Quit，再跑一次这个文件。
)

echo.
echo 开始下载 %MODEL%（第一次比较久，中断了重跑会接着下）
echo.
ollama pull %MODEL%
if errorlevel 1 goto FAILED

echo.
echo ==========================================================
echo  好了。回到界面：「问老师」-^> 齿轮 -^> 服务商选「本地 Ollama」
echo.
echo    接口地址：http://127.0.0.1:11434/v1
echo    模型名：  %MODEL%
echo    密钥：    随便填（本地不需要）
echo ==========================================================
echo.
pause
exit /b 0

:NOOLLAMA
echo 这台机器上还没有 Ollama，正在打开下载页...
echo 装好（一路下一步）之后再双击一次这个文件。
start "" "https://ollama.com/download/windows"
pause
exit /b 1

:FAILED
echo.
echo 下载失败了。检查网络，或者换个小的（重跑一次选 2）。
pause
exit /b 1
