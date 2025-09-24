# build_vectorstore.py

import os
import json
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain.schema import Document
from langchain.embeddings import HuggingFaceEmbeddings
from langchain.vectorstores import Chroma
from pypdf import PdfReader

# -------------------
# 1. Paths
# -------------------
PDF_DIR = "data/raw/pdf"
TXT_DIR = "data/raw/txt"
OUTPUT_DIR = "chroma_db"  # where your vector DB will be stored

# -------------------
# 2. Load documents
# -------------------
def load_pdfs(pdf_dir):
    docs = []
    for fname in os.listdir(pdf_dir):
        if not fname.lower().endswith(".pdf"):
            continue
        path = os.path.join(pdf_dir, fname)
        print(f"Loading PDF: {fname}")
        reader = PdfReader(path)
        for i, page in enumerate(reader.pages):
            text = page.extract_text() or ""
            if text.strip():
                docs.append(Document(
                    page_content=text,
                    metadata={"source": fname, "page": i+1}
                ))
    return docs

def load_txts(txt_dir):
    docs = []
    for fname in os.listdir(txt_dir):
        if not fname.lower().endswith(".txt"):
            continue
        path = os.path.join(txt_dir, fname)
        print(f"Loading TXT: {fname}")
        with open(path, "r", encoding="utf-8") as f:
            text = f.read()
        docs.append(Document(
            page_content=text,
            metadata={"source": fname}
        ))
    return docs

# -------------------
# 3. Split into chunks
# -------------------
def chunk_documents(docs, chunk_size=1000, overlap=200):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=overlap
    )
    chunks = splitter.split_documents(docs)
    print(f"Split into {len(chunks)} chunks")
    return chunks

# -------------------
# 4. Build embeddings + save vector store
# -------------------
def build_vectorstore(chunks, persist_directory=OUTPUT_DIR):
    print("Creating embeddings...")
    embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")

    print("Building Chroma vector store...")
    vectordb = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=persist_directory
    )
    vectordb.persist()
    print(f"Vector DB saved to: {persist_directory}")

# -------------------
# Main
# -------------------
if __name__ == "__main__":
    pdf_docs = load_pdfs(PDF_DIR)
    txt_docs = load_txts(TXT_DIR)

    all_docs = pdf_docs + txt_docs
    print(f"Total documents loaded: {len(all_docs)}")

    chunks = chunk_documents(all_docs)
    build_vectorstore(chunks)
