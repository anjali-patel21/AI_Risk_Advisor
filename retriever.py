import os
from dotenv import load_dotenv
from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate

# Load .env file
load_dotenv()
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

# 1. Load embeddings
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

# 2. Load ChromaDB
vectordb = Chroma(
    persist_directory="./chroma_db",
    embedding_function=embeddings,
)

retriever = vectordb.as_retriever(search_kwargs={"k": 3})

# 3. Setup Gemini LLM
llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",  # or gemini-1.5-pro
    temperature=0.2,
    google_api_key=GOOGLE_API_KEY,
)


# Custom prompt template

prompt_template = """
You are a GRC assistant. 
Your task is to answer user compliance questions using the provided context from regulations and risk register best practices.

Steps:
1. Provide a clear answer to the user query.
2. Suggest practical compliance guidelines if applicable.
3. If the query asks for a risk or risk register, generate it as a JSON format with these fields:
   - Risk ID
   - Risk Description
   - Impact
   - Likelihood
   - Mitigation / Control
   - Owner

Always use the context below. If the context is not enough, say "Additional regulatory interpretation is required."

Context:
{context}

Question:
{question}

Answer:
"""

QA_PROMPT = PromptTemplate(
    input_variables=["context", "question"],
    template=prompt_template,
)

# 4. Build RetrievalQA pipeline
qa_chain = RetrievalQA.from_chain_type(
    llm=llm,
    retriever=retriever,
    chain_type="stuff",
    chain_type_kwargs={"prompt": QA_PROMPT},
    return_source_documents=True,
)


def run_query(query: str):
    """Run the QA chain for a given query and print the result and sources."""
    if not query or not query.strip():
        print("Empty query provided. Please enter a valid question.")
        return

    try:
        response = qa_chain.invoke({"query": query})
    except Exception as e:
        print(f"Error running query: {e}")
        return

    print("Answer:\n", response.get("result", "No result"))
    print("\nSources:")
    for doc in response.get("source_documents", []):
        print(" -", doc.metadata.get("source", "Unknown"))


def query_and_return(query: str) -> dict:
    """Run the QA chain and return a JSON-serializable dict with answer and sources.

    This is intended for API use. It does not print to stdout.
    """
    if not query or not query.strip():
        return {"error": "Empty query provided."}

    try:
        response = qa_chain.invoke({"query": query})
    except Exception as e:
        return {"error": str(e)}

    result = response.get("result")
    sources = [doc.metadata.get("source", "Unknown") for doc in response.get("source_documents", [])]
    return {"answer": result, "sources": sources}


def main():
    import argparse

    parser = argparse.ArgumentParser(description="Run RetrievalQA against the Chroma DB.")
    parser.add_argument("-q", "--query", help="Query string. If omitted, will prompt interactively.")
    args = parser.parse_args()

    if args.query:
        # Single-shot mode when query is provided via CLI
        run_query(args.query)
        return

    # Interactive REPL mode
    print("Interactive mode. Type your question and press Enter. Type 'exit' or 'quit' to leave.")
    while True:
        try:
            user_query = input("\nEnter your query: ")
        except EOFError:
            print("\nNo input received. Exiting.")
            break

        if not user_query:
            # empty input — ask again
            print("Please enter a question or type 'exit' to quit.")
            continue

        if user_query.strip().lower() in {"exit", "quit"}:
            print("Exiting. Goodbye.")
            break

        run_query(user_query)

        # ask if the user wants to continue
        try:
            cont = input("\nDo you have another question? (y/n): ")
        except EOFError:
            print("\nNo input received. Exiting.")
            break

        if cont.strip().lower() not in {"y", "yes"}:
            print("Exiting. Goodbye.")
            break


if __name__ == "__main__":
    main()
