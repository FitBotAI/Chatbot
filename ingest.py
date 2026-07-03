import os
from dotenv import load_dotenv
from llama_index.core import VectorStoreIndex, SimpleDirectoryReader
from llama_index.core.node_parser import SentenceSplitter
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.core import Settings

load_dotenv()

# 1. Load semua PDF dari folder Dataset
print("Loading PDFs from Dataset/...")
documents = SimpleDirectoryReader(input_dir="./Dataset").load_data()
print(f"  Loaded {len(documents)} document(s).")

# 2. Chunking lebih kecil agar retrieval lebih presisi
#    chunk_size=256 (dari 512) → potongan lebih granular
#    chunk_overlap=64 (dari 50) → lebih banyak konteks yang overlapping antar chunk
text_splitter = SentenceSplitter(chunk_size=256, chunk_overlap=64)

# 3. Embedding model lokal (gratis)
embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")

Settings.text_splitter = text_splitter
Settings.embed_model = embed_model

# 4. Build index
print("Embedding & indexing (ini mungkin butuh 1-2 menit)...")
index = VectorStoreIndex.from_documents(documents, show_progress=True)

# 5. Simpan ke disk (menimpa index lama)
index.storage_context.persist(persist_dir="./storage")
print("Done! Index baru (chunk_size=256) tersimpan di folder storage/")