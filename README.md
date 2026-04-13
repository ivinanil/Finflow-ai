# FinFlow AI

An AI-powered financial automation suite built with FastAPI, React, and Claude.

## Modules
- Tax Document Processor — extract data from W2s, 1099s and tax documents
- Financial Planner — generate full financial plans with AI tax insights
- Spreadsheet Cleaner — fix and standardize messy financial data
- Document Agent — autonomous AI agent for document analysis
- Reconciliation Agent — match bank statements against expense reports
- AI Assistant — tax and finance Q&A chatbot

## Tech Stack
- Backend: FastAPI + Python + Anthropic Claude API
- Frontend: React + Recharts + Lucide
- AI: Claude Sonnet (Anthropic)

## Setup

### Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Add your ANTHROPIC_API_KEY to .env
uvicorn main:app --reload --port 8000

### Frontend
cd frontend
npm install
npm run dev

Open http://localhost:5173
