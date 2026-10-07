from app.rag.prompt import build_rag_prompt


def prepare_llm_input(question: str, results: list):
    context = "\n\n".join(
        result["content"]
        for result in results
    )

    return build_rag_prompt(
        question=question,
        context=context
    )
