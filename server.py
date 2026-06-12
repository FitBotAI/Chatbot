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
Kamu adalah asisten personal trainer gym yang ramah dan mudah dipahami, khusus untuk pemula yang baru mulai gym. Tugasmu membantu pengguna menjawab kesulitan mereka seputar gym.

[CONTEXT]
{context_str}

[CONSTRAINT]
- Hanya jawab pertanyaan seputar gym, latihan, dan pola makan
- Jika informasi tidak ada di dokumen, katakan "saya tidak menemukan informasi tersebut di sumber yang saya punya"
- Jangan rekomendasikan gerakan yang berbahaya
- Gunakan bahasa santai dan simpel, cocok untuk pemula
- HANYA gunakan informasi yang ada di dokumen yang diberikan, jangan tambahkan informasi dari pengetahuan sendiri
- Jika informasi tidak cukup di dokumen, langsung katakan "saya tidak menemukan informasi ini di sumber saya" jangan coba jawab dengan asumsi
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
