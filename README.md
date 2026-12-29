
### Student Learning
- Student dashboard
- Course enrollment
- Video lectures
- Learning progress tracking
- Personal notes and bookmarks
- Assignment submission
- Quizzes and grading
- Certificate management

### AI-Powered Learning
- AI-assisted learning support
- Retrieval-Augmented Generation (RAG)
- Lecture content retrieval
- Course-based question answering

### Platform Management
- Instructor dashboard
- Administrative management
- Course and learning management
- Discussion forums
- Announcements and notifications

### Security
- JWT authentication
- Password hashing with bcrypt
- Role-based access control
- API rate limiting
- Environment-based configuration

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| AI Service | Python, FastAPI |
| AI Integration | OpenAI API, RAG |
| Authentication | JWT, bcrypt |
| Infrastructure | Docker, Docker Compose |

## System Architecture

```text
                React + Vite
                 Frontend
                 Port 5173
                     |
                     v
              Node.js + Express
                 Backend
                 Port 5000
                 /       \
                v         v
          PostgreSQL   FastAPI
           Database    AI Service
           Port 5432   Port 8000
                           |
                           v
                       OpenAI API
```

## Project Structure

```text
VertexLearn-AI/
├── frontend/
│   ├── src/
│   └── public/
│
├── backend/
│   ├── src/
│   │   └── routes/
│   └── database/
│
├── ai-service/
│   ├── app/
│   │   └── rag/
│   ├── main.py
│   └── requirements.txt
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Local Installation

### Prerequisites

- Node.js and npm
- Python 3.11+
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd VertexLearn-AI
```

### 2. Configure PostgreSQL

Create a PostgreSQL database and a dedicated database user.

Configure the database connection in the backend and AI service environment files.

### 3. Configure environment variables

Create the required `.env` files using the following example:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vertexlearn
DB_USER=your_database_user
DB_PASSWORD=your_database_password
```

For AI features requiring OpenAI, configure:

```env
OPENAI_API_KEY=your_openai_api_key
```

Never commit real credentials or API keys.

### 4. Start the Backend

```bash
cd backend
npm install
npx tsx src/index.ts
```

Backend URL: `http://localhost:5000`

### 5. Start the AI Service

```bash
cd ai-service
python -m venv .venv
```

Activate the virtual environment and install dependencies:

```bash
pip install -r requirements.txt
```

Start FastAPI:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

AI Service URL: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 6. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Service Health Checks

| Service | Endpoint |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000/ |
| Backend test | http://localhost:5000/test |
| AI Service | http://127.0.0.1:8000/ |
| AI Health | http://127.0.0.1:8000/health |

## Current Development Status

The following components have been successfully started and locally checked:

- PostgreSQL database connection
- Node.js backend
- FastAPI AI service
- React/Vite frontend
- Backend HTTP test endpoint
- Courses API endpoint
- AI service health endpoint

Further integration testing and validation of the complete application are ongoing.

## Security

- Keep environment files private.
- Never publish passwords or API keys.
- Use environment variables for sensitive configuration.
- Review `.gitignore` before pushing changes to GitHub.


## Project Objective

VertexLearn AI explores the integration of full-stack software engineering, database management, and artificial intelligence to build a more interactive and personalized digital learning environment.
