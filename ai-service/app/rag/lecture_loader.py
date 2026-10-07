from app.database import get_connection


def get_lecture_content(lecture_id: int):
    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT title, description
            FROM lectures
            WHERE id = %s
            """,
            (lecture_id,)
        )

        row = cursor.fetchone()

        if not row:
            return None

        title, description = row

        return f"{title}\n\n{description}"

    finally:
        connection.close()
