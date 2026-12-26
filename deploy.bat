@echo off
cd /d C:\pelayananasrama-next.js

set MSG=%*
if "%MSG%"=="" set MSG=update

echo === 1. BUILD ===
call npm run build
if errorlevel 1 goto gagal

echo === 2. GIT ADD ===
git add .
git status --short

git diff --cached --quiet
if not errorlevel 1 goto push

echo === 3. GIT COMMIT ===
git commit -m "%MSG%"
if errorlevel 1 goto gagal

:push
echo === 4. GIT PUSH ===
git push
if errorlevel 1 goto gagal

echo === SELESAI, Vercel deploy otomatis ===
pause
exit /b 0

:gagal
echo === GAGAL, proses berhenti. Perbaiki error di atas dulu ===
pause
exit /b 1