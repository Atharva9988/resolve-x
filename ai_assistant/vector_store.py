
from pathlib import Path
from uuid import uuid4

from qdrant_client import QdrantClient, models

BASE_DIR = Path(__file__).resolve().parent.parent
QDRANT_PATH = BASE_DIR / "qdrant_data"

COLLECTION_NAME = "resolvex_knowledge"
VECTOR_SIZE = 384

# Create the client only when Qdrant operations are needed.
_client = None


def get_client():
    global _client

    if _client is None:
        _client = QdrantClient(path=str(QDRANT_PATH))

    return _client


def create_collection():
    client = get_client()

    if not client.collection_exists(COLLECTION_NAME):
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=models.VectorParams(
                size=VECTOR_SIZE,
                distance=models.Distance.COSINE,
            ),
        )


def store_chunks(chunks, embeddings, organization_id, source_name):
    if len(chunks) != len(embeddings):
        raise ValueError("Chunks and embeddings count must match.")

    if not chunks:
        return

    client = get_client()
    create_collection()

    points = []

    for chunk, embedding in zip(chunks, embeddings):
        points.append(
            models.PointStruct(
                id=str(uuid4()),
                vector=embedding,
                payload={
                    "organization_id": organization_id,
                    "source_name": source_name,
                    "text": chunk,
                },
            )
        )

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=points,
    )


def search_chunks(query_embedding, organization_id, limit=5):
    client = get_client()
    create_collection()

    results = client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_embedding,
        query_filter=models.Filter(
            must=[
                models.FieldCondition(
                    key="organization_id",
                    match=models.MatchValue(value=organization_id),
                )
            ]
        ),
        limit=limit,
        with_payload=True,
    )

    return [
        {
            "text": point.payload["text"],
            "source_name": point.payload["source_name"],
            "score": point.score,
        }
        for point in results.points
    ]
