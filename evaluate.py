"""
evaluate.py

Importable RAGAS evaluation module for FitBotAI.
Provides three standard RAG metrics that cover the full pipeline:
  - context_relevance:  retrieval quality (query vs retrieved context)
  - faithfulness:       grounding quality (answer vs retrieved context)
  - answer_relevance:   output quality (query vs answer)
"""

from sklearn.metrics.pairwise import cosine_similarity
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

_embed_model: HuggingFaceEmbedding | None = None

_STOP_WORDS = {
    "yang", "dan", "di", "ke", "dari", "adalah", "dengan", "untuk",
    "ini", "itu", "pada", "atau", "juga", "tidak", "bisa", "akan",
    "the", "a", "an", "is", "are", "in", "of", "to", "and", "or",
}


def _embed_model_instance() -> HuggingFaceEmbedding:
    global _embed_model
    if _embed_model is None:
        _embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")
    return _embed_model


def context_relevance(query: str, context: str) -> float:
    """
    Measures retrieval quality.
    Rationale: If the retrieved context is not relevant to the question,
    the generated answer cannot be correct regardless of model quality.
    Method: cosine similarity between query and context embeddings.
    """
    model = _embed_model_instance()
    emb_q = model.get_text_embedding(query)
    emb_c = model.get_text_embedding(context)
    score = cosine_similarity([emb_q], [emb_c])[0][0]
    return round(float(score), 4)


def faithfulness(answer: str, context: str) -> float:
    """
    Measures grounding quality (hallucination prevention).
    Method: cosine similarity between the generated answer and the retrieved context.
    Rationale: A faithful answer should be semantically very close to the context it is based on.
    """
    if not answer.strip() or not context.strip():
        return 0.0
    model = _embed_model_instance()
    emb_a = model.get_text_embedding(answer)
    emb_c = model.get_text_embedding(context)
    score = cosine_similarity([emb_a], [emb_c])[0][0]
    return round(float(score), 4)


def answer_relevance(query: str, answer: str) -> float:
    """
    Measures output quality.
    Rationale: The answer should semantically address the question asked,
    not drift to unrelated information.
    Method: cosine similarity between query and answer embeddings.
    """
    model = _embed_model_instance()
    emb_q = model.get_text_embedding(query)
    emb_a = model.get_text_embedding(answer)
    score = cosine_similarity([emb_q], [emb_a])[0][0]
    return round(float(score), 4)


def evaluate_turn(question: str, context: str, answer: str) -> dict:
    return {
        "context_relevance": context_relevance(question, context),
        "faithfulness": faithfulness(answer, context),
        "answer_relevance": answer_relevance(question, answer),
    }
