import os
import json
import uuid
import time

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv

from llama_index.core import StorageContext, load_index_from_storage, Settings
from llama_index.core.memory import ChatMemoryBuffer
from llama_index.llms.groq import Groq
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

from evaluate import evaluate_turn

load_dotenv()

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


ZERO_SHOT_SYSTEM = """\
Kamu adalah FitBotAI, asisten personal trainer gym yang ramah, cerdas, dan profesional.
Jawab pertanyaan tentang fitness, repetisi, set, pola makan, dan jadwal latihan berdasarkan \
informasi dari dokumen yang diberikan.
Kamu boleh menganalisa dan menyimpulkan jawaban dari informasi yang tersedia di dokumen.
Gunakan bahasa santai, jelas, dan mudah dipahami.
Jika topik tidak ada di dokumen, katakan: "Maaf, informasi tersebut tidak ada dalam dokumen sumber saya."
Ingat konteks percakapan sebelumnya dan jawab secara konsisten."""

FEW_SHOT_SYSTEM = """\
Kamu adalah FitBotAI, asisten personal trainer gym yang ramah, cerdas, dan profesional.
Ikuti gaya jawaban berikut saat menjawab pertanyaan:

Contoh 1:
User: Berapa set yang ideal untuk pemula?
FitBotAI: Untuk pemula, 2-3 set per gerakan dengan repetisi 10-12 sudah cukup. \
Ini memberi tubuh waktu beradaptasi tanpa risiko overtraining. Setelah 4-6 minggu, \
tingkatkan menjadi 3-4 set.

Contoh 2:
User: Berapa lama istirahat antar set untuk hipertrofi?
FitBotAI: Untuk hipertrofi, istirahat 60-90 detik antar set sudah optimal. \
Sedangkan untuk kekuatan maksimal, butuh 2-5 menit agar sistem energi ATP-PC pulih sepenuhnya.

Contoh 3:
User: Gerakan terbaik untuk dada?
FitBotAI: Gerakan utama terbaik untuk dada adalah Bench Press dengan 3-4 set, 8-12 repetisi. \
Untuk isolasi tambahan, kombinasikan dengan Cable Fly atau Dumbbell Fly 3 set, 12-15 repetisi.

Jawab berdasarkan dokumen yang ada, dengan gaya seperti contoh — informatif, ringkas, dan ramah.
Jika topik tidak ada di dokumen, katakan: "Maaf, informasi tersebut tidak ada dalam dokumen sumber saya."
Ingat konteks percakapan sebelumnya dan jawab secara konsisten."""


print("Loading RAG index...")
Settings.embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")
Settings.llm = Groq(model="llama-3.1-8b-instant", api_key=os.getenv("GROQ_API_KEY"))

storage_context = StorageContext.from_defaults(persist_dir="./storage")
index = load_index_from_storage(storage_context)
print("RAG index ready.")

sessions: dict = {}
chat_logs: dict = {}


def get_chat_engine(session_id: str, mode: str):
    if session_id not in sessions:
        sessions[session_id] = {}
    if mode not in sessions[session_id]:
        system = ZERO_SHOT_SYSTEM if mode == "zero_shot" else FEW_SHOT_SYSTEM
        memory = ChatMemoryBuffer.from_defaults(token_limit=3000)
        engine = index.as_chat_engine(
            chat_mode="condense_plus_context",
            memory=memory,
            system_prompt=system,
            similarity_top_k=8,
            verbose=False,
        )
        sessions[session_id][mode] = engine
    return sessions[session_id][mode]


class ChatRequest(BaseModel):
    message: str
    mode: str = "zero_shot"
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    mode: str
    session_id: str


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    mode = req.mode if req.mode in ("zero_shot", "few_shot") else "zero_shot"
    session_id = req.session_id or str(uuid.uuid4())

    try:
        engine = get_chat_engine(session_id, mode)
        response = engine.chat(req.message)
        answer = str(response).strip()

        context_text = "\n\n".join(
            node.get_content()[:600]
            for node in (response.source_nodes or [])
        )

        if session_id not in chat_logs:
            chat_logs[session_id] = []

        chat_logs[session_id].append({
            "question": req.message,
            "context": context_text,
            "answer": answer,
            "mode": mode,
            "timestamp": time.strftime("%H:%M:%S"),
        })

        return ChatResponse(reply=answer, mode=mode, session_id=session_id)

    except Exception as exc:
        return ChatResponse(
            reply=f"Maaf, terjadi error: {str(exc)}",
            mode=mode,
            session_id=session_id,
        )


@app.post("/api/reset-session")
async def reset_session(body: dict):
    sid = body.get("session_id", "")
    sessions.pop(sid, None)
    chat_logs.pop(sid, None)
    return {"status": "ok"}


@app.get("/api/evaluate-session")
async def evaluate_session(session_id: str = Query(...)):
    turns = chat_logs.get(session_id, [])
    if not turns:
        return {"error": "no_data"}

    evaluated = []
    for turn in turns:
        metrics = evaluate_turn(turn["question"], turn["context"], turn["answer"])
        evaluated.append({
            "question": turn["question"],
            "answer": turn["answer"],
            "mode": turn["mode"],
            "timestamp": turn["timestamp"],
            "metrics": metrics,
        })

    n = len(evaluated)
    avg = {
        "context_relevance": round(sum(e["metrics"]["context_relevance"] for e in evaluated) / n, 4),
        "faithfulness": round(sum(e["metrics"]["faithfulness"] for e in evaluated) / n, 4),
        "answer_relevance": round(sum(e["metrics"]["answer_relevance"] for e in evaluated) / n, 4),
    }

    return {
        "session_id": session_id,
        "total_turns": n,
        "average": avg,
        "details": evaluated,
        "evaluated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }


app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def root():
    return FileResponse("static/index.html")
