from openai import OpenAI
from dotenv import load_dotenv
import os

load_dotenv()

api_key = os.getenv("OPENAI_API_KEY")

client = OpenAI(api_key=api_key) if api_key else None


def create_embedding(text: str):
    """
    Create an embedding vector for the given text.
    """

    if not text.strip():
        raise ValueError("Text cannot be empty.")

    if not client:
        raise RuntimeError("OpenAI API key is not configured.")

    response = client.embeddings.create(
        model="text-embedding-3-small",
        input=text
    )

    return response.data[0].embedding