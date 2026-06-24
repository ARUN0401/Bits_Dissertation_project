@echo off
echo Starting ShopAI Development Servers...
echo.

REM Start backend in new window
echo Starting FastAPI backend on :8000...
start "ShopAI Backend" cmd /k "cd /d %~dp0backend && venv311\Scripts\activate && uvicorn main:app --reload --host 0.0.0.0 --port 8000"

REM Wait 3 seconds
timeout /t 3 /nobreak >nul

REM Start frontend in new window
echo Starting Next.js frontend on :3000...
start "ShopAI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both servers starting...
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo API Docs: http://localhost:8000/docs
echo.
timeout /t 5 /nobreak >nul
start http://localhost:3000
