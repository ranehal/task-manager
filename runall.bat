@echo off
echo Starting Simple Todo Task Manager...
cd /d "%~dp0"
start http://localhost:3000
npm run dev