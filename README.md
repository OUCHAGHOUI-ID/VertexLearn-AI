\# VertexLearn AI



An AI-powered Learning Management System (LMS) built with React, Node.js, PostgreSQL, FastAPI, and Docker.



\## 🚀 Overview



VertexLearn AI is a full-stack Learning Management System designed to provide students with an interactive learning experience.



The platform includes course enrollment, video lectures, progress tracking, notes, bookmarks, assignments, quizzes, certificates, discussion features, notifications, and an AI-powered tutor.



\## ✨ Features



\### 🎓 Student Learning



\* Student dashboard

\* Course enrollment

\* Video lectures

\* Learning progress tracking

\* Notes and bookmarks

\* Assignment submission

\* Quizzes and auto-grading

\* Certificate generation



\### 🤖 AI-Powered Learning



\* AI Tutor

\* Course-material-based question answering

\* Retrieval-Augmented Generation (RAG)

\* Lecture content retrieval

\* AI-generated learning assistance

\* Personalized learning support



\### 👨‍🏫 Platform Management



\* Instructor dashboard

\* Admin panel

\* Course and learning management

\* Discussion forum

\* Announcements

\* Notifications

\* Content moderation and reporting



\### 🔐 Security



\* JWT-based authentication

\* Password hashing with bcrypt

\* Role-based access control

\* API rate limiting

\* Security headers

\* Environment-based configuration

\* Secrets excluded through `.gitignore`



\## 🛠️ Tech Stack



\### Frontend



\* React

\* TypeScript

\* Vite

\* HTML

\* CSS



\### Backend



\* Node.js

\* Express

\* TypeScript

\* PostgreSQL

\* JWT

\* bcrypt

\* Multer

\* Nodemailer



\### AI Service



\* Python

\* FastAPI

\* OpenAI API

\* RAG pipeline

\* pgvector

\* PostgreSQL



\### Infrastructure



\* Docker

\* Docker Compose

\* Nginx

\* Redis

\* PostgreSQL



\## 🏗️ Architecture



```text

&#x20;                   ┌─────────────────────┐

&#x20;                   │      Frontend       │

&#x20;                   │   React + Vite      │

&#x20;                   │      Port 5173      │

&#x20;                   └──────────┬──────────┘

&#x20;                              │

&#x20;                   ┌──────────▼──────────┐

&#x20;                   │       Backend       │

&#x20;                   │ Node.js + Express    │

&#x20;                   │      Port 5000      │

&#x20;                   └───────┬───────┬─────┘

&#x20;                           │       │

&#x20;                ┌──────────▼──┐ ┌─▼──────────────┐

&#x20;                │ PostgreSQL  │ │  AI Service    │

&#x20;                │ + pgvector  │ │ FastAPI :8000  │

&#x20;                └─────────────┘ └───────┬────────┘

&#x20;                                        │

&#x20;                                 ┌──────▼──────┐

&#x20;                                 │ OpenAI API  │

&#x20;                                 └─────────────┘

```



\## 🐳 Running with Docker



Make sure Docker Desktop is running.



From the project root:



```bash

docker compose build

docker compose up -d

```



Check running containers:



```bash

docker compose ps

```



\### Services



| Service    | Port |

| ---------- | ---: |

| Frontend   | 5173 |

| Backend    | 5000 |

| AI Service | 8000 |

| PostgreSQL | 5432 |

| Redis      | 6379 |



\### Application URLs



Frontend:



```text

http://localhost:5173

```



Backend:



```text

http://localhost:5000

```



AI Service:



```text

http://localhost:8000

```



Backend health check:



```text

http://localhost:5000/

```



AI service health check:



```text

http://localhost:8000/health

```



\## ⚙️ Environment Variables



Create environment files for services that require secrets.



Example:



```env

DB\_HOST=localhost

DB\_PORT=5432

DB\_NAME=vertexlearn

DB\_USER=vertexlearn

DB\_PASSWORD=your\_password

OPENAI\_API\_KEY=your\_api\_key

```



\*\*Never commit real API keys, passwords, or other secrets to GitHub.\*\*



\## 🤖 AI Tutor



The AI Tutor uses course and lecture information to retrieve relevant learning content before generating an answer.



The RAG pipeline includes:



```text

Lecture Content

&#x20;     ↓

Chunking

&#x20;     ↓

Embeddings

&#x20;     ↓

Vector Storage

&#x20;     ↓

Similarity Retrieval

&#x20;     ↓

Relevant Course Context

&#x20;     ↓

AI Response

```



The project uses PostgreSQL with pgvector for vector-based course content retrieval.



\## 🔒 API Rate Limiting



The backend includes lightweight in-memory rate limiting for local/demo deployment.



\* General API: 100 requests per IP per minute

\* Authentication endpoints: 10 requests per IP per 15 minutes

\* Excess requests receive HTTP 429 responses



\## 📁 Project Structure



```text

VertexLearn-AI/

│

├── frontend/

│   ├── src/

│   ├── public/

│   └── Dockerfile

│

├── backend/

│   ├── src/

│   ├── database/

│   └── Dockerfile

│

├── ai-service/

│   ├── app/

│   │   └── rag/

│   ├── main.py

│   ├── requirements.txt

│   └── Dockerfile

│

├── docker-compose.yml

├── certificate.pdf

├── .gitignore

└── README.md

```



\## 🧪 Current Status



\* Frontend running successfully in Docker

\* Backend running successfully in Docker

\* PostgreSQL connection verified

\* AI service health endpoint verified

\* Authentication and dashboard flow tested

\* Course enrollment tested

\* AI Tutor course-context retrieval tested

\* API rate limiting tested

\* Security headers configured

\* Project pushed to GitHub



\## ⚠️ AI Provider Configuration



The AI Tutor retrieval pipeline is functional. Full LLM-generated responses require a valid, funded OpenAI API configuration.



Do not expose the API key in source code or GitHub.



\## 👩‍💻 Author



\*\*Deepika Pervala\*\*



GitHub:

https://github.com/deepikapervala



\## 📌 Project



\*\*VertexLearn AI — AI-Powered Learning Management System\*\*



Built as a full-stack project combining web development, backend engineering, databases, Docker, and AI/RAG technologies.



