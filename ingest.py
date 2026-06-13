import os
from dotenv import load_dotenv
from llama_index.core import VectorStoreIndex, SimpleDirectoryReader
from llama_index.core.node_parser import SentenceSplitter
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.core import Settings

load_dotenv()

# 1. Load PDF
print("Loading PDF...")
documents = SimpleDirectoryReader(
    input_dir="./Dataset"
).load_data()

# 2. Chunking setting
text_splitter = SentenceSplitter(chunk_size=512, chunk_overlap=50)

# 3. Embedding model (gratis, jalan lokal)
embed_model = HuggingFaceEmbedding(
    model_name="BAAI/bge-small-en-v1.5"
)

Settings.text_splitter = text_splitter
Settings.embed_model = embed_model

# 4. Buat index (embedding + simpan ke vector DB)
print("Embedding & indexing...")
index = VectorStoreIndex.from_documents(documents)

# 5. Simpan ke disk
index.storage_context.persist(persist_dir="./storage")
print("Done! Index tersimpan di folder storage/")