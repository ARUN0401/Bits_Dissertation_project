@echo off
REM AI Shopieee Backend — FastAPI server startup
REM Uses Python 3.11 which has all required packages installed
cd /d "D:\Dissertation projec-bits-final\backend"
"C:\Users\a2r0u\AppData\Local\Programs\Python\Python311\python.exe" -m uvicorn main:app --reload --host 0.0.0.0 --port 8001
