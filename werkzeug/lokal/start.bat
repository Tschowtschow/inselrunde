@echo off
setlocal
cd /d "%~dp0"
title Inselrunde Test
echo.
echo   Inselrunde, lokaler Test
echo.
echo   1  Alter Stand (visual-v3)
echo   2  Neuer Stand (M1 Ruhige Fahrt)
echo.
choice /c 12 /n /m "  Welche Version? [1/2] "
if errorlevel 2 (set "ST=verbessert"&set "NA=M1 neu"&set "PO=8124") else (set "ST=ausgang"&set "NA=M1 alt"&set "PO=8123")
powershell -NoProfile -ExecutionPolicy Bypass -File "server.ps1" -Ordner "%ST%" -Name "%NA%" -Port %PO%
if errorlevel 1 pause
