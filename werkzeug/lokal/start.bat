@echo off
setlocal
cd /d "%~dp0"
title Inselrunde Test
echo.
echo   Inselrunde, lokaler Test
echo.
echo   1  Ausgangsstand V3 (unveraendert)
echo   2  Verbesserter Stand (performance-v3)
echo.
choice /c 12 /n /m "  Welche Version? [1/2] "
if errorlevel 2 (set "ST=verbessert"&set "NA=V3 verbessert"&set "PO=8124") else (set "ST=ausgang"&set "NA=V3 Ausgangsstand"&set "PO=8123")
powershell -NoProfile -ExecutionPolicy Bypass -File "server.ps1" -Ordner "%ST%" -Name "%NA%" -Port %PO%
if errorlevel 1 pause
