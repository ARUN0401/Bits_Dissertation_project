@echo off
echo ============================================================
echo  ShopAI - Multi-Agent AI E-Commerce System Setup
echo  MTech AIML Dissertation Project
echo ============================================================
echo.

REM Check prerequisites
echo [1/6] Checking prerequisites...
python --version >nul 2>&1 || (echo ERROR: Python not found. Install Python 3.11+ && pause && exit /b 1)
node --version >nul 2>&1 || (echo ERROR: Node.js not found. Install Node.js 18+ && pause && exit /b 1)
docker --version >nul 2>&1 || (echo WARNING: Docker not found. Manual DB setup needed.)
echo OK

REM Setup environment
echo [2/6] Setting up environment...
if not exist ".env" (
    copy .env.example .env
    echo Created .env from template. Edit it with your API keys.
)

REM Backend setup
echo [3/6] Installing backend dependencies...
cd backend
python -m venv venv
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet
echo Backend dependencies installed.
cd ..

REM Frontend setup
echo [4/6] Installing frontend dependencies...
cd frontend
npm install --legacy-peer-deps --quiet
echo Frontend dependencies installed.
cd ..

REM Dataset generation
echo [5/6] Generating product dataset...
cd backend
call venv\Scripts\activate.bat
cd ..\datasets\scripts
python generate_data.py
echo Dataset generated.
cd ..\..

echo [6/6] Setup complete!
echo.
echo ============================================================
echo  Next Steps:
echo  1. Start PostgreSQL and Redis (or: docker-compose up -d postgres redis)
echo  2. Run: cd backend ^&^& venv\Scripts\activate ^&^& python -m uvicorn main:app --reload
echo  3. Run: cd datasets\scripts ^&^& python seed_database.py
echo  4. Run: cd datasets\scripts ^&^& python generate_embeddings.py
echo  5. Run: cd frontend ^&^& npm run dev
echo  6. Open: http://localhost:3000
echo  7. API Docs: http://localhost:8000/docs
echo ============================================================
pause
