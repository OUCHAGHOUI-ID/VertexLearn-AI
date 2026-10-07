from app.rag.embeddings import create_embedding
from app.rag.retriever import search_similar_chunks


def retrieve_context(query: str, limit: int = 5):
    query_embedding = create_embedding(query)

    results = search_similar_chunks(
        query_embedding,
        limit=limit
    )

    return results


def build_context(results):
    if not results:
        return ""

    return "\n\n".join(
        result["content"]
        for result in results
    )
