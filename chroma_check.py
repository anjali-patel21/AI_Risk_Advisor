from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings

# same embedding model as before
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

vectordb = Chroma(
    persist_directory="./chroma_db",
    embedding_function=embeddings,
)

query = "How do I build a risk register for compliance?"
results = vectordb.similarity_search(query, k=3)

for i, res in enumerate(results):
    print(f"\nResult {i+1}:")
    print(res.page_content[:300], "...")
