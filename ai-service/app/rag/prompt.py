def build_rag_prompt(question: str, context: str):
    return f"""
You are an AI learning assistant for VertexLearn.

Answer the user's question using only the provided course context.

Course Context:
{context}

User Question:
{question}

Instructions:
- Give a clear and helpful answer.
- Use only the information available in the course context.
- If the answer is not available in the context, say that the information is not available in the provided course material.
"""
