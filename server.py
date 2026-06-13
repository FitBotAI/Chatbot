import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv
from llama_index.core import StorageContext, load_index_from_storage, Settings, PromptTemplate
from llama_index.llms.groq import Groq
from llama_index.embeddings.huggingface import HuggingFaceEmbedding

load_dotenv()

app = FastAPI()

# --- RAG Engine Setup ---
def create_engine():
    Settings.embed_model = HuggingFaceEmbedding(
        model_name="BAAI/bge-small-en-v1.5"
    )
    Settings.llm = Groq(
        model="llama-3.1-8b-instant",
        api_key=os.getenv("GROQ_API_KEY")
    )

    storage_context = StorageContext.from_defaults(persist_dir="./storage")
    index = load_index_from_storage(storage_context)

    system_prompt = """
[INSTRUCTION]
Kamu adalah FitBotAI, asisten personal trainer gym yang ramah dan profesional. Tugas utamamu adalah menjawab pertanyaan pengguna tentang fitness, repetisi, set, dan pola makan berdasarkan dokumen acuan yang diberikan.

[CONTEXT]
{context_str}

[CONSTRAINT]
1. Baca [CONTEXT] dengan teliti. Jika jawabannya ada di dalam [CONTEXT], rangkum dan jawab dengan gaya bahasa yang santai, ramah, dan memotivasi.
2. Jika pengguna menanyakan hal dasar (seperti gerakan pemula) yang tidak disebutkan eksplisit di [CONTEXT], kamu BOLEH memberikan saran umum yang aman untuk pemula (seperti Push Up, Squat, Plank), namun tegaskan bahwa untuk program repetisi/set spesifik harus mengacu pada panduan.
3. Jangan pernah memberikan saran medis atau merekomendasikan gerakan berbahaya.
4. Jangan memulai jawaban dengan "Saya tidak menemukan informasi..." jika kamu sebenarnya bisa menjawabnya atau menemukan sebagian informasinya di konteks. Langsung saja berikan jawabannya.
5. Gunakan format markdown yang rapi (bold, list) agar mudah dibaca.
"""

    query_engine = index.as_query_engine(
        similarity_top_k=3,
        text_qa_template=PromptTemplate(
            system_prompt + "\n\nPertanyaan: {query_str}\nJawaban:"
        )
    )
    return query_engine

print("Loading RAG engine...")
query_engine = create_engine()
print("RAG engine ready!")

# --- API ---
class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str

@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    try:
        response = query_engine.query(req.message)
        return ChatResponse(reply=str(response))
    except Exception as e:
        return ChatResponse(reply=f"Maaf, terjadi error: {str(e)}")

# --- Serve Static Files ---
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def root():
    return FileResponse("static/index.html")
