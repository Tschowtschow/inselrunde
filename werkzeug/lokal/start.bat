@echo off
setlocal
cd /d "%~dp0"
title Inselrunde Test
echo.
echo   Inselrunde, lokaler Test
echo.
echo   1  M1 bisher (letzter Test)
echo   2  M1 neu (runde Kehren, Einblenden, Weltfehler behoben)
echo.
choice /c 12 /n /m "  Welche Version? [1/2] "
if errorlevel 2 (set "ST=verbessert"&set "NA=M1 zusammengefuehrt"&set "PO=8124") else (set "ST=ausgang"&set "NA=M1 bisher"&set "PO=8123")
powershell -NoProfile -ExecutionPolicy Bypass -File "server.ps1" -Ordner "%ST%" -Name "%NA%" -Port %PO%
if errorlevel 1 pause
