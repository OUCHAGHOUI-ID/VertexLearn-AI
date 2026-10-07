from app.rag.chunking import chunk_text
from app.rag.embeddings import create_embedding
from app.database import get_connection


def ingest_document(text: str, course_id: int, lecture_id: int):
    """
    Split course material into chunks, create embeddings,
    and save them to PostgreSQL.
    """

    chunks = chunk_text(text)
    connection = get_connection()

    try:
        cursor = connection.cursor()

        for index, chunk in enumerate(chunks):
            embedding = create_embedding(chunk)

            cursor.execute(
                """
                INSERT INTO course_embeddings
                (course_id, lecture_id, chunk_index, content, embedding)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (course_id, lecture_id, index, chunk, embedding)
            )

        connection.commit()

        return {
            "course_id": course_id,
            "lecture_id": lecture_id,
            "chunks_created": len(chunks)
        }

    finally:
        connection.close()