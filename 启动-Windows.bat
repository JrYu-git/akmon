@echo off
rem ============================================================
rem  砺石 · C 语言修行台 —— Windows 启动器
rem  双击运行：起本地服务 + 打开浏览器
rem ============================================================
setlocal enabledelayedexpansion
chcp 65001 >nul
cd /d "%~dp0"

set "PY="
for %%c in (py python) do (
    if not defined PY (
        where %%c >nul 2>nul && (
            %%c -c "import sys" >nul 2>nul && set "PY=%%c"
        )
    )
)

if not defined PY goto NOPY

echo.
echo   砺石 · C 语言修行台
echo   正在启动本地服务 ...
start "砺石服务" cmd /c "%PY% web\本地代理.py"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/index.html"
echo.
echo   浏览器已打开：http://127.0.0.1:8765/index.html
echo   关掉「砺石服务」窗口 = 停止服务。
echo.
pause
exit /b 0

:NOPY
echo.
echo   没找到可用的 Python，直接打开网页版。
echo   除了「问老师」，其他功能都能用。
start "" "web\index.html"
echo.
echo   想用「问老师」：去 python.org 装 Python 3.7+，
echo   安装时勾上 "Add python.exe to PATH"，再双击这个文件。
echo.
pause
exit /b 1
