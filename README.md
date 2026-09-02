# ThinkInLogic 🧠

**Adaptive Coding Practice & Placement Readiness Platform powered by Reinforcement Learning**

ThinkInLogic is an AI-assisted learning platform designed to personalize coding practice and technical skill development based on a student's learning performance.

The platform combines a **Q-Learning reinforcement learning engine** with a full-stack learning environment to dynamically recommend learning paths based on assessment performance, coding progress, and topic dependencies.

> **Core idea:** Instead of giving every student the same learning sequence, ThinkInLogic models the student's learning state and uses reinforcement learning to recommend what they should learn next.

---

## 🚀 Why ThinkInLogic?

Traditional coding practice platforms generally provide the same set of problems or predefined learning paths to every learner.

ThinkInLogic approaches this as a **sequential decision-making problem**.

A student's performance continuously changes their learning state:

```text
MCQ Performance
      +
Coding Performance
      +
Topic Prerequisites
      ↓
Student Learning State
      ↓
Q-Learning Agent
      ↓
Recommended Topic / Learning Action
      ↓
New Performance
      ↓
Updated Learning State
```

The recommendation engine therefore learns which learning actions are more appropriate for different student states.

---

## 🤖 Reinforcement Learning Engine

The core intelligence of ThinkInLogic is a **Q-Learning based adaptive recommendation engine**, implemented as an independent Python service.

### Learning formulation

The recommendation problem is modeled using:

* **State** — representation of the student's current learning condition based on performance and topic progress
* **Actions** — possible learning topics/actions that can be recommended
* **Reward** — feedback derived from the learner's subsequent performance
* **Q-Value** — estimated usefulness of taking an action from a particular learning state

The Q-Learning agent updates its knowledge as the learner progresses, allowing recommendations to adapt to changing performance.

### High-level architecture

```text
┌───────────────────────────────────────────┐
│              React Frontend               │
│                                           │
│  Assessments • Coding • Progress •       │
│  Recommendations • Analytics              │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
┌───────────────────────────────────────────┐
│          Node.js / Express Backend        │
│                                           │
│  Authentication • APIs • Student Data    │
│  Assessment Results • Learning Progress  │
└──────────────┬────────────────────────────┘
               │
               │ Recommendation Request
               ▼
┌───────────────────────────────────────────┐
│          Python RL Engine                 │
│                                           │
│             Q-Learning Agent              │
│                                           │
│  State → Action → Reward → Q-Update      │
└─────────────────────┬─────────────────────┘
                      │
                      ▼
              Recommended Topic
```

The RL engine is exposed through a **Flask API**, allowing the main application to communicate with the recommendation model independently.

---

## ✨ Key Features

### 🎯 Adaptive Learning Recommendations

Personalized learning recommendations generated using a Q-Learning agent based on learner performance and topic progress.

### 📝 Intelligent Assessments

Multiple-choice assessments with topic-level evaluation to capture a learner's strengths and weaknesses.

### 💻 Coding Practice

Coding problems organized by difficulty to track practical programming performance.

### 📊 Progress & Placement Analytics

Track learning progress and generate placement-readiness insights from assessment and coding performance.

### 👥 Role-Based Platform

Supports different platform roles:

* **Admin** — course, topic and platform management
* **Student** — assessments, coding practice and personalized learning
* **Mentor** — optional mentoring and learner monitoring functionality

### 🔐 Authentication & Security

* JWT-based authentication
* Google OAuth
* Role-based access control
* Secure API communication

### 🐳 Secure Code Execution

Docker-based code execution provides an isolated environment for running coding submissions.

---

## 🏗️ Technology Stack

| Component      | Technology                                 |
| -------------- | ------------------------------------------ |
| Frontend       | React                                      |
| Backend        | Node.js, Express.js                        |
| AI / ML        | Python, Q-Learning, Reinforcement Learning |
| RL API         | Flask                                      |
| Database       | MongoDB                                    |
| Authentication | JWT, Google OAuth                          |
| Code Execution | Docker                                     |
| Architecture   | Full-stack + independent ML service        |

---

## 📁 Repository Structure

```text
ThinkInLogic/
│
├── backend/          # Node.js + Express REST API
│
├── frontend/         # React application
│
├── rl-engine/        # Python Flask Q-Learning service
│
├── docs/             # Project documentation and design notes
│
└── README.md
```

---

## 🔄 How the AI Recommendation Flow Works

```text
1. Student completes an assessment
              ↓
2. Performance is evaluated at topic level
              ↓
3. Student's learning state is updated
              ↓
4. State is sent to the RL engine
              ↓
5. Q-Learning agent evaluates possible actions
              ↓
6. Highest-value learning action is selected
              ↓
7. Recommended topic is returned
              ↓
8. Student continues learning
              ↓
9. New performance provides feedback
              ↓
10. Q-values are updated
```

This creates an adaptive feedback loop where recommendations can evolve with the learner.

---

## 🧪 Research

ThinkInLogic is also the basis of the research work:

**"ThinkInLogic: A Discretized State-Space Q-Learning Framework for Adaptive Coding Recommendation Systems"**

The research explores the use of a discretized state-space representation and Q-Learning to generate personalized coding-learning recommendations using learner performance, assessments, and prerequisite topic dependencies.

🏆 **Best Paper — First Prize, Research Conclave 2026**
PSG College of Technology

---

## ⚙️ Getting Started

### Prerequisites

Make sure the following are installed:

* Node.js
* npm
* Python 3.10+
* MongoDB
* Docker

### 1. Clone the repository

```bash
git clone https://github.com/JawaharPaisal/ThinkInLogic.git
cd ThinkInLogic
```

### 2. Start MongoDB

Ensure MongoDB is running locally.

### 3. Start the RL Engine

```bash
cd rl-engine

python -m venv .venv
```

Activate the virtual environment.

**Windows:**

```powershell
.\.venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the service:

```bash
python app.py
```

The RL service runs on:

```text
http://localhost:8000
```

### 4. Start the Backend

```bash
cd ../backend
npm install
npm start
```

The backend runs on:

```text
http://localhost:5000
```

### 5. Start the Frontend

```bash
cd ../frontend
npm install
npm start
```

The frontend runs on:

```text
http://localhost:3000
```

---

## 🔐 Environment Configuration

### Backend

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=
JWT_SECRET=
FRONTEND_URL=http://localhost:3000
RL_ENGINE_URL=http://localhost:8000
```

### Frontend

Create `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### RL Engine

Create `rl-engine/.env`:

```env
PORT=8000
```

> Never commit API keys, passwords, database credentials, JWT secrets, or other sensitive values to the repository.

---

## 📸 Screenshots

### Learning Platform

<img width="1866" height="1038" alt="ThinkInLogic dashboard" src="https://github.com/user-attachments/assets/f0dc6fd6-36fc-4423-b9cd-597c6b01a156" />

### Assessments

<img width="1862" height="1037" alt="ThinkInLogic assessment interface" src="https://github.com/user-attachments/assets/cc8c9a693-a91f-4498-9061-cb8c9e3121e1" />

### Learning & Coding Experience

<img width="1851" height="1033" alt="ThinkInLogic learning interface" src="https://github.com/user-attachments/assets/4f669ffb-1861-4908-8c92-088f3705ab24" />

---

## 🔮 Future Work

Potential directions for extending ThinkInLogic include:

* Deep reinforcement learning for larger state spaces
* Context-aware recommendation strategies
* More granular learner modeling
* Improved reward-function design
* Learning-path optimization across multiple prerequisite graphs
* Experimentation and evaluation of recommendation policies

---

## 👨‍💻 Project

**ThinkInLogic**
Adaptive Coding Practice & Placement Readiness Platform

Built using **Reinforcement Learning + Full-Stack Engineering**.

If you are interested in adaptive learning systems, reinforcement learning, or AI-powered education, feel free to explore the repository.
