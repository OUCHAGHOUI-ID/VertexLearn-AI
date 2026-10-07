from app.database import get_connection


def search_similar_chunks(query_embedding, limit: int = 5):
    """
    Search course chunks using vector similarity.
    """

    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT
                id,
                course_id,
                lecture_id,
                chunk_index,
                content,
                embedding <=> %s::vector AS distance
            FROM course_embeddings
            ORDER BY embedding <=> %s::vector
            LIMIT %s
            """,
            (query_embedding, query_embedding, limit)
        )

        rows = cursor.fetchall()

        return [
            {
                "id": row[0],
                "course_id": row[1],
                "lecture_id": row[2],
                "chunk_index": row[3],
                "content": row[4],
                "distance": row[5],
            }
            for row in rows
        ]

    finally:
        connection.close()
