# ThinkInLogic

**ThinkInLogic** is an AI-assisted learning platform for coding and technical skill development. It combines a React frontend, Node.js backend, MongoDB persistence, and a Python-based reinforcement learning engine to deliver adaptive learning recommendations.

## Key Features

- Role-based access: **Admin**, **Student**, and optional **Mentor**
- Course and topic management with content structure
- Multiple choice assessments with hidden topic-level evaluation
- Coding practice problems organized by difficulty
- Personalized recommendations powered by a Q-learning agent
- Progress tracking and placement readiness analytics

## Repository Structure

```text
ThinkInLogic/
  backend/      # Node.js + Express API
  frontend/     # React application
  rl-engine/    # Python Flask Q-learning service
  docs/         # Project documentation and design notes
  README.md     # Project overview and setup instructions
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Python 3.10+ (or compatible)
- MongoDB

### 1. Start MongoDB

Ensure MongoDB is running locally before launching the services.

### 2. Run the RL engine

```powershell
cd "d:\SEM4-major project\ThinkInLogic\rl-engine"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The RL service should be available at `http://localhost:8000`.

### 3. Run the backend

```powershell
cd "d:\SEM4-major project\ThinkInLogic\backend"
npm install
npm start
```

The backend API should be available at `http://localhost:5000`.

### 4. Run the frontend

```powershell
cd "d:\SEM4-major project\ThinkInLogic\frontend"
npm install
npm start
```

The frontend should open at `http://localhost:3000`.

## Configuration

### Environment variables

- `backend/.env`
  - `PORT=5000`
  - `MONGODB_URI=`
  - `JWT_SECRET=`
  - `FRONTEND_URL=http://localhost:3000`
  - `RL_ENGINE_URL=http://localhost:8000`
- `frontend/.env`
  - `REACT_APP_API_URL=http://localhost:5000/api`
- `rl-engine/.env`
  - `PORT=8000`

## Useful Commands

- Start backend in development mode: `npm run dev`
- Run frontend: `npm start`
- Install backend dependencies: `npm install`
- Install frontend dependencies: `npm install`
- Install RL engine dependencies: `pip install -r requirements.txt`

## Notes

- The `frontend` directory is currently tracked as a nested git repository; if you want it included in the main repo, remove the embedded repository configuration and commit it normally.
- For RL details, see `rl-engine/README.md`.

## Screenshots
<img width="1866" height="1038" alt="Screenshot 2026-03-24 103201" src="https://github.com/user-attachments/assets/f0dc6fd6-36fc-4423-b9cd-597c6b01a156" />

<img width="1862" height="1037" alt="Screenshot 2026-03-24 103746" src="https://github.com/user-attachments/assets/cc2ca693-a91f-4494-9061-cb8c9e3121e1" />

<img width="1851" height="1033" alt="Screenshot 2026-03-24 103828" src="https://github.com/user-attachments/assets/4f669ffb-c032-48fd-8f92-0d674c3d6b17" />

<img width="1919" height="1067" alt="Screenshot 2026-03-24 104222" src="https://github.com/user-attachments/assets/7fa428d6-1861-4908-8c92-088f3705ab24" />

<img width="1919" height="1066" alt="Screenshot 2026-03-24 104329" src="https://github.com/user-attachments/assets/5b34ac2f-bfea-439a-8c91-221e100bfd00" />

<img width="1919" height="1057" alt="Screenshot 2026-03-24 104431" src="https://github.com/user-attachments/assets/e2c1faae-42ff-4c8b-a1d1-e2bab34371ee" />

<img width="1864" height="1039" alt="Screenshot 2026-04-25 110428" src="https://github.com/user-attachments/assets/58a52a6a-60ec-4acf-bcaa-51f404725197" />

Thanking You...
