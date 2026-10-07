from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from openai import OpenAI
import os

from app.database import get_connection


# =========================================================
# LOAD ENVIRONMENT VARIABLES
# =========================================================

load_dotenv()


# =========================================================
# FASTAPI APP
# =========================================================

app = FastAPI(
    title="VertexLearn AI Service"
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# OPENAI CONFIGURATION
# =========================================================

api_key = os.getenv("OPENAI_API_KEY")

client = OpenAI(
    api_key=api_key
) if api_key else None


# =========================================================
# REQUEST MODELS
# =========================================================

class ChatRequest(BaseModel):
    message: str


class RAGLectureRequest(BaseModel):
    question: str
    lecture_id: int
    mode: str = "Beginner"


# =========================================================
# BASIC ROUTES
# =========================================================

@app.get("/")
def root():
    return {
        "message": "VertexLearn AI Service is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "ai-service"
    }


@app.get("/config")
def config():
    return {
        "openai_key_configured": bool(api_key)
    }


@app.get("/ai/status")
def ai_status():

    if client:
        return {
            "status": "ready",
            "message": "AI service is ready to use the LLM provider."
        }

    return {
        "status": "not_configured",
        "message": "LLM API key is not configured yet."
    }


# =========================================================
# NORMAL AI CHAT
# =========================================================

@app.post("/ai/chat")
def ai_chat(request: ChatRequest):

    if not client:
        raise HTTPException(
            status_code=500,
            detail="OpenAI API key is not configured."
        )

    try:

        response = client.responses.create(
            model="gpt-5.6",
            input=request.message
        )

        return {
            "message": request.message,
            "response": response.output_text
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# =========================================================
# RAG - LECTURE CONTEXT + DIFFICULTY MODE
# =========================================================



# =========================================================
# MASTERY SCORE TRACKING
# =========================================================

@app.get("/ai/mastery/{student_id}/{course_id}")
def get_mastery_score(student_id: int, course_id: int):

    try:
        conn = get_connection()
        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT
                COALESCE(SUM(qa.score), 0),
                COALESCE(SUM(qa.total_marks), 0)
            FROM quiz_attempts qa
            JOIN quizzes q
                ON q.id = qa.quiz_id
            WHERE qa.student_id = %s
              AND q.course_id = %s
            """,
            (student_id, course_id)
        )

        result = cursor.fetchone()

        total_score = result[0] or 0
        total_marks = result[1] or 0

        if total_marks > 0:
            mastery_score = round(
                (total_score / total_marks) * 100
            )
        else:
            mastery_score = 0

        cursor.close()
        conn.close()

        return {
            "student_id": student_id,
            "course_id": course_id,
            "mastery_score": mastery_score,
            "total_score": total_score,
            "total_marks": total_marks
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Mastery tracking failed: {str(e)}"
        )



# =========================================================
# STUDY PLAN + RECOMMENDATION
# =========================================================

@app.post("/ai/study-plan")
def create_study_plan(student_id: int, course_id: int):

    try:
        conn = get_connection()
        cursor = conn.cursor()

        # -------------------------------------------------
        # Get quiz mastery for the course
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                COALESCE(SUM(qa.score), 0),
                COALESCE(SUM(qa.total_marks), 0)
            FROM quiz_attempts qa
            JOIN quizzes q
                ON q.id = qa.quiz_id
            WHERE qa.student_id = %s
              AND q.course_id = %s
            """,
            (student_id, course_id)
        )

        result = cursor.fetchone()
        total_score = result[0] or 0
        total_marks = result[1] or 0

        if total_marks > 0:
            mastery_score = round(
                (total_score / total_marks) * 100
            )
        else:
            mastery_score = 0

        # -------------------------------------------------
        # Build a deterministic study plan
        # -------------------------------------------------

        if mastery_score >= 80:
            recommendation = (
                "Your quiz mastery is strong. Review key concepts, "
                "practice application questions, and move to advanced topics."
            )
        elif mastery_score >= 50:
            recommendation = (
                "Review the concepts where you lost marks, then "
                "practice another quiz before moving to advanced topics."
            )
        else:
            recommendation = (
                "Start with the core course concepts, review lecture "
                "material carefully, and practice basic questions."
            )

        plan_content = (
            f"Study Plan for Course {course_id}\n\n"
            f"Current mastery: {mastery_score}%\n\n"
            f"Recommendation:\n{recommendation}\n\n"
            "Suggested routine:\n"
            "1. Review the current lecture material.\n"
            "2. Ask the AI Tutor about unclear concepts.\n"
            "3. Practice quiz questions.\n"
            "4. Review mistakes and repeat weak topics.\n"
        )

        # -------------------------------------------------
        # Save the latest study plan
        # -------------------------------------------------

        cursor.execute(
            """
            INSERT INTO study_plans
                (student_id, course_id, plan_content)
            VALUES
                (%s, %s, %s)
            RETURNING id
            """,
            (student_id, course_id, plan_content)
        )

        plan_id = cursor.fetchone()[0]

        conn.commit()
        cursor.close()
        conn.close()

        return {
            "plan_id": plan_id,
            "student_id": student_id,
            "course_id": course_id,
            "mastery_score": mastery_score,
            "recommendation": recommendation,
            "study_plan": plan_content
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Study plan generation failed: {str(e)}"
        )

@app.post("/ai/rag/lecture")
def rag_lecture(request: RAGLectureRequest):

    question = request.question.strip()
    lecture_id = request.lecture_id
    mode = request.mode.strip().title()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question is required."
        )

    allowed_modes = {
        "Beginner": "Explain the concept in very simple, beginner-friendly language. Use short explanations and simple examples where possible.",
        "Intermediate": "Explain the concept with moderate technical detail. Include important terminology and practical relationships between the concepts.",
        "Advanced": "Explain the concept with deeper technical detail. Include relevant technical terminology, relationships, and implementation-level context when supported by the lecture material."
    }

    if mode not in allowed_modes:
        raise HTTPException(
            status_code=400,
            detail="Invalid mode. Use Beginner, Intermediate, or Advanced."
        )

    try:

        # -------------------------------------------------
        # Connect to PostgreSQL
        # -------------------------------------------------

        conn = get_connection()
        cursor = conn.cursor()

        # -------------------------------------------------
        # Get lecture
        # -------------------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                title,
                description
            FROM lectures
            WHERE id = %s
            """,
            (lecture_id,)
        )

        lecture = cursor.fetchone()

        cursor.close()
        conn.close()

        # -------------------------------------------------
        # Lecture not found
        # -------------------------------------------------

        if not lecture:
            raise HTTPException(
                status_code=404,
                detail="Lecture not found."
            )

        # -------------------------------------------------
        # Lecture data
        # -------------------------------------------------

        lecture_id_db = lecture[0]
        lecture_title = lecture[1]
        lecture_content = lecture[2]

        # -------------------------------------------------
        # Build AI Tutor prompt with difficulty mode
        # -------------------------------------------------

        mode_instruction = allowed_modes[mode]

        prompt = f"""
You are an AI Tutor for VertexLearn AI.

Difficulty Mode:
{mode}

Answer the student's question using the course context provided below.

Student Question:
{question}

Course Context:
{lecture_title}

{lecture_content}

Instructions:
- Use only the provided course context.
- {mode_instruction}
- Do not introduce information that is not supported by the provided course context.
- If the answer is not available in the context, say that the information is not available in the provided lecture material.
"""

        # -------------------------------------------------
        # Return RAG context
        # -------------------------------------------------

        return {
            "question": question,
            "lecture_id": lecture_id_db,
            "mode": mode,
            "prompt": prompt.strip()
        }

    except HTTPException:
        raise

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"RAG processing failed: {str(e)}"
        )
