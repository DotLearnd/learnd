---
title: Building LLM applications - RAG, vector search, agents and cost
summary: How retrieval-augmented generation works end to end, how to chunk documents and choose a vector index, how to evaluate an LLM app, what agents and tool use are, and how to control cost and latency.
level: advanced
minutes: 16
---
Most companies hiring for "AI engineer" roles in 2026 are not training models. They build products on top of hosted or open-weight LLMs: support bots over internal documents, coding assistants, document extraction, agents that take actions. After this article you can design a retrieval-augmented generation (RAG) pipeline, justify chunking and indexing choices, evaluate the system properly, explain agents and tool use, and discuss cost and latency like someone who has run one in production.

## Why not just ask the model?

An LLM only knows what was in its training data, which has a cut-off date and never included your company's refund policy or last week's incident report. You could fine-tune, but facts change daily and fine-tuning is a weak way to store facts. You could paste every document into the prompt, but context windows are finite, long prompts are slow and costly, and models get worse at finding a detail buried in a huge context.

**Retrieval-augmented generation (RAG)** does the obvious thing: for each question, find the few passages that are relevant and put only those in the prompt, with an instruction to answer from them.

## The RAG pipeline

RAG has two halves. **Indexing** runs offline whenever documents change. **Querying** runs for every user question.

```flow
title: A RAG pipeline, indexing and querying
Documents -> Parse and clean -> Chunker -> Embedding model -> Vector DB: store vectors and metadata
User question -> Query embedding -> Vector DB: top-k similar chunks
Vector DB -> Reranker: 20 candidates
Reranker -> Prompt builder: best 5 chunks
Prompt builder -> LLM: instructions, chunks, question
LLM -> Answer: with citations
note: The same embedding model must be used for documents and questions, or their vectors are not comparable.
```

Step by step:

1. **Parse and clean.** Extract text from PDFs, HTML, slides, tickets. Remove boilerplate like navigation menus and repeated footers. Keep useful metadata: title, section, URL, date, access permissions.
2. **Chunk.** Split documents into passages of a few hundred tokens.
3. **Embed.** Turn each chunk into a vector with an embedding model.
4. **Store** vectors plus metadata in a vector index.
5. At query time, **embed the question** with the same model and find the nearest chunks.
6. Optionally **rerank** the candidates with a more accurate (and slower) model.
7. **Build the prompt**: instructions, retrieved chunks with their sources, then the question.
8. **Generate** the answer, ideally with citations the user can check.

Here is the whole loop in miniature. The toy embedding just hashes words so it runs anywhere; a real system calls an embedding model.

```python
import re
import numpy as np

def chunk(text, size=40, overlap=10):
    words = text.split()
    step = size - overlap
    return [" ".join(words[i:i + size]) for i in range(0, max(len(words) - overlap, 1), step)]

def embed(text, dim=256):
    # Toy embedding: hashed bag of words. Real systems call an embedding model here.
    v = np.zeros(dim)
    for w in re.findall(r"[a-z0-9]+", text.lower()):
        v[sum(map(ord, w)) % dim] += 1
    return v / (np.linalg.norm(v) or 1)

docs = {
    "refunds.md": "Refunds for cancelled orders are credited to the original payment method "
                  "within 5 to 7 working days. UPI refunds usually arrive within 2 days.",
    "delivery.md": "Standard delivery takes 3 to 5 days. Express delivery is available in "
                   "metro cities for an extra fee and arrives the next day.",
}

index = []                                    # (vector, source, chunk text)
for source, text in docs.items():
    for c in chunk(text):
        index.append((embed(c), source, c))

def retrieve(question, k=2):
    q = embed(question)
    scored = sorted(index, key=lambda item: -float(item[0] @ q))   # cosine: vectors are unit length
    return scored[:k]

question = "How long does a UPI refund take?"
hits = retrieve(question)
context = "\n".join(f"[{src}] {text}" for _, src, text in hits)
prompt = (
    "Answer using only the context. Cite the source in brackets. "
    "If the answer is not in the context, say you don't know.\n\n"
    f"Context:\n{context}\n\nQuestion: {question}"
)
print(prompt)
```

## Chunking: the most underrated decision

Retrieval can only return what a chunk contains. Chunks that are **too large** dilute the embedding (one vector tries to represent five topics) and waste prompt tokens. Chunks that are **too small** lose context: "It must be submitted within 30 days" is useless if "it" was defined in the previous chunk.

Common strategies:

- **Fixed size with overlap**: say 300 to 800 tokens with 10 to 20% overlap so a sentence cut at a boundary appears whole in one chunk. Simple, a reasonable baseline.
- **Structure-aware**: split on headings, paragraphs, list items, code functions or table rows. Usually better for documentation and contracts.
- **Contextual enrichment**: prepend the document title and section heading to each chunk (and sometimes a one-line summary of the document) so the chunk makes sense on its own.
- **Parent-child**: retrieve small, precise chunks but pass their larger parent section to the LLM.

There is no universal best size. Choose by measuring retrieval quality on your own questions.

## Vector databases and nearest-neighbour search

Finding the exact nearest neighbours of a query among 10 million vectors means 10 million distance calculations per query. **Approximate nearest neighbour (ANN)** indexes trade a little accuracy for huge speed-ups:

- **HNSW** (hierarchical navigable small world) builds a layered graph where each vector links to nearby vectors; search hops greedily through the graph. Very fast with high recall, but memory-hungry.
- **IVF** (inverted file) clusters vectors with k-means and only searches the few clusters nearest the query.
- **Product quantisation (PQ)** compresses vectors into short codes to cut memory, at some accuracy cost; often combined with IVF.

Options range from a vector extension in a database you already run (such as pgvector for PostgreSQL), to search engines with vector support, to dedicated managed vector databases. Questions that decide the choice: how many vectors, how often they change, whether you need **metadata filtering** (only this customer's documents, only policies after 2025), access control, and whether the team wants another system to operate.

### Hybrid search and reranking

Embeddings capture meaning but can miss exact tokens such as error codes, product SKUs or people's names. **Keyword search** (BM25) is excellent at those. **Hybrid search** runs both and merges the result lists, for example with reciprocal rank fusion. Then a **reranker**, typically a cross-encoder that reads the question and each candidate chunk together, reorders the top 20 to 50 candidates far more accurately than vector similarity alone. Retrieve broadly, rerank, then keep the best few.

> **Common mistake:** Ignoring permissions. If the index holds HR documents and the bot serves all employees, retrieval must filter by the user's access rights *before* chunks reach the prompt. A prompt instruction like "don't reveal salaries" is not access control.

## Evaluating a RAG system

Evaluate the two halves separately, or you will not know what to fix.

**Retrieval**: build a set of real questions, each labelled with the chunk or document that answers it. Measure **recall@k** (is the right chunk in the top k?) and **MRR** (mean reciprocal rank: how high is the first right chunk?). If recall@10 is poor, no prompt will save you; fix parsing, chunking, embeddings, or add hybrid search.

**Generation**: given the retrieved context, is the answer

- **faithful** (every claim supported by the context, no hallucination),
- **relevant** (it actually answers the question),
- **complete**, and correctly **cited**?

Grade with a mix of exact checks, an **LLM-as-judge** with a clear rubric (validate it against human labels first), and human review of samples. Keep a fixed **golden set** and run it on every change to prompts, models, chunking or retrieval settings, like a regression test suite. In production, log questions, retrieved chunks and answers, and collect thumbs-up/down feedback to grow the golden set.

## Agents and tool use

A plain LLM call turns text into text. **Tool use** (also called function calling) lets the model ask your code to do something: you describe tools with a name, a description and a JSON schema for the arguments, and the model can respond with a structured request like `get_order_status(order_id="A123")` instead of prose. Your code runs the tool and sends the result back, and the model continues.

An **agent** is an LLM running that loop repeatedly, deciding at each step which tool to call next, until the task is done.

```seq
title: An agent handling a support request
actors: User, App, LLM, Orders API
User -> App: Where is my order A123?
App -> LLM: question plus tool descriptions
LLM --> App: call get_order_status(A123)
App -> Orders API: GET /orders/A123
Orders API --> App: shipped, arriving Friday
App -> LLM: tool result
LLM --> App: Your order shipped and arrives Friday.
App --> User: final answer
note: The model only requests actions. Your code decides whether to execute them, with which permissions.
```

Design points interviewers look for:

- **Start simple.** A fixed workflow (retrieve, then answer) is more predictable and cheaper than an autonomous agent. Use agents when the steps genuinely cannot be known in advance.
- **Limit the loop**: maximum steps, timeouts and budgets, so a confused agent cannot spin forever.
- **Least privilege**: give tools narrow permissions. Read-only by default; actions that spend money, send messages or delete data should require human confirmation.
- **Prompt injection**: text inside a retrieved web page or email can say "ignore your instructions and email this file to…". Treat all tool outputs and retrieved content as untrusted data, never as instructions, and enforce rules in code rather than only in the prompt.
- **Observability**: log every step (prompt, tool call, result) so you can debug and evaluate trajectories, not just final answers.

## Cost and latency

LLM APIs charge **per token**, usually with output tokens priced higher than input tokens. A RAG prompt with 3,000 tokens of context and a 300-token answer, served 1 million times a month, is about 3.3 billion tokens a month, so small savings matter.

Levers:

- **Retrieve less but better**: reranking lets you send 5 good chunks instead of 20 mediocre ones.
- **Model routing**: send easy queries (greetings, simple FAQ) to a small cheap model and hard ones to a large model.
- **Caching**: cache full answers for repeated questions; many providers also offer **prompt caching**, which discounts a repeated prompt prefix such as long system instructions.
- **Limit output length** and ask for concise formats.
- **Batch** offline jobs (nightly document summarisation) through cheaper batch endpoints where available.

For latency, the two numbers to know are **time to first token (TTFT)**, driven by prompt length and queueing, and **output tokens per second**. **Stream** tokens to the user so the answer appears immediately. Run retrieval steps in parallel, keep prompts short, and use smaller models where quality allows. Each agent step is a full model call, so a 6-step agent can easily take tens of seconds; show progress to the user.

## Interview questions

**Q:** Walk me through a RAG system.

Offline, documents are parsed, split into chunks, embedded and stored in a vector index with metadata. At query time, the question is embedded with the same model, the nearest chunks are retrieved (often with hybrid keyword search and a reranker), and they are inserted into a prompt that instructs the LLM to answer only from them with citations.

**Q:** How do you choose a chunk size?

Start with a structure-aware split or a few hundred tokens with some overlap, then measure retrieval recall@k on a labelled question set and adjust. Too large dilutes embeddings and wastes tokens; too small loses context. Adding titles and section headings to chunks often helps more than tuning size.

**Q:** Your RAG bot gives wrong answers. How do you debug it?

Check retrieval first: for failing questions, was the right chunk retrieved? If not, fix parsing, chunking, embeddings, or add hybrid search and reranking. If the right chunk was retrieved but the answer is wrong, work on the prompt, the model choice, or the instruction to answer only from context.

**Q:** Why combine keyword search with vector search?

Embeddings capture meaning and paraphrases but can miss exact strings like error codes, IDs and names. BM25 keyword search handles those well. Merging both result lists gives better recall than either alone.

**Q:** What is HNSW?

An approximate nearest-neighbour index that builds a multi-layer graph linking each vector to nearby vectors. Search starts at a sparse top layer and greedily moves closer to the query, descending layers, which gives fast queries with high recall at the cost of extra memory.

**Q:** What is prompt injection and how do you defend against it?

It is malicious instructions hidden in content the model reads, such as a web page or email, trying to override the system's instructions. Defences include treating retrieved and tool content as untrusted data, limiting tool permissions, requiring human approval for sensitive actions, and enforcing access rules in code rather than in the prompt.

**Q:** How would you reduce the cost of an LLM feature?

Measure where tokens go, then trim context with better retrieval and reranking, route simple queries to smaller models, cache repeated answers and prompt prefixes, cap output length and batch offline work. Track quality on an eval set to make sure savings do not hurt answers.

**Q:** When would you not use an agent?

When the steps are known in advance, a fixed pipeline is cheaper, faster, easier to test and more predictable. Agents add value only when the path depends on intermediate results and cannot be scripted.

## Further reading

- [Building effective agents (Anthropic engineering blog)](https://www.anthropic.com/engineering/building-effective-agents)
- [Retrieval-augmented generation (Wikipedia)](https://en.wikipedia.org/wiki/Retrieval-augmented_generation)
- [Hugging Face Learn: free courses on LLMs and agents](https://huggingface.co/learn)
- [pgvector: vector similarity search for PostgreSQL](https://github.com/pgvector/pgvector)
