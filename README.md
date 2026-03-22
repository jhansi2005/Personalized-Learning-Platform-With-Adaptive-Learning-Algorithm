# Personalized Learning Platform
## Adaptive Learning Algorithm

A full-stack learning platform that adapts to individual learning styles using **Bayesian Knowledge Tracing (BKT)** and **Item Response Theory (IRT)**.

---

## Prerequisites

Before running, make sure you have these installed:

| Tool | Version | Check Command |
|------|---------|---------------|
| **Python** | 3.8+ | `python3 --version` |
| **Node.js** | 18+ | `node --version` |
| **npm** | 9+ | `npm --version` |

---

## Setup Instructions

### 1. Backend Setup

```bash
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Start the server (auto-seeds the database)
python3 app.py
```

The API will run at **http://localhost:5001**

### 2. Frontend Setup

```bash
cd frontend

# Install Node.js dependencies
npm install

# Start the Expo dev server
npx expo start
```

Then:
- Press **w** to open in web browser
- Scan the QR code with **Expo Go** app (iOS/Android)
- Press **i** for iOS simulator or **a** for Android emulator

---

## Project Structure

```
backend/
  app.py               - Flask REST API (12 endpoints)
  models.py            - SQLite database schema
  adaptive_engine.py   - BKT + IRT algorithms
  seed_data.py         - Sample courses, topics, quiz questions
  requirements.txt     - Python dependencies

frontend/
  App.js               - Navigation (auth-conditional routing)
  src/
    AuthContext.js      - Auth state management
    config.js           - API URL configuration
    theme.js            - Design system (colors, spacing)
    screens/
      LoginScreen.js
      RegisterScreen.js
      StudentDashboard.js
      TopicsScreen.js
      LessonsScreen.js
      QuizScreen.js
      InstructorDashboard.js
      ChatbotScreen.js
```

---

## Features

- Adaptive quizzes with BKT mastery tracking and IRT ability estimation
- Personalized AI recommendations based on learning progress
- Student dashboard with mastery visualization
- Instructor analytics with per-student performance drill-down
- AI chatbot for learning guidance
- Role-based auth (Student / Instructor)
- Timer-based quizzes with difficulty auto-adjustment

---

## Test Accounts

After starting the backend, the database auto-seeds. Register a new account through the app, or use the API:

```bash
# Register a student
curl -X POST http://localhost:5001/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Student","email":"student@test.com","password":"test123","role":"student"}'

# Register an instructor
curl -X POST http://localhost:5001/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Instructor","email":"instructor@test.com","password":"test123","role":"instructor"}'
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Port 5001 in use | Change port in `backend/app.py` and `frontend/src/config.js` |
| Can't connect from phone | Update `frontend/src/config.js` with your LAN IP (e.g. `http://192.168.x.x:5001/api`) |
| Module not found (Python) | Run `pip install -r requirements.txt` again |
| Expo errors | Run `npm install` in the `frontend/` directory |
