from app.rag.rag import build_context
from app.rag.prompt import build_rag_prompt
from app.rag.lecture_loader import get_lecture_content


def prepare_lecture_rag_prompt(question: str, lecture_id: int):
    lecture_content = get_lecture_content(lecture_id)

    if not lecture_content:
        return None

    results = [
        {
            "content": lecture_content
        }
    ]

    context = build_context(results)

    return build_rag_prompt(
        question=question,
        context=context
    )
