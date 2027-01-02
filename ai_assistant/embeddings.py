
from fastembed import TextEmbedding


MODEL_NAME = "BAAI/bge-small-en-v1.5"


embedding_model = TextEmbedding(
    model_name=MODEL_NAME
)


def generate_embeddings(text_chunks):
    """
    Convert text chunks into numerical vectors.
    """

    if not text_chunks:
        return []

    embeddings = embedding_model.embed(text_chunks)

    return [embedding.tolist() for embedding in embeddings]
