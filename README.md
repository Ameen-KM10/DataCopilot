# DataCopilot: ChatGPT-like RAG Data Analysis App

## Overview

DataCopilot is a Retrieval-Augmented Generation (RAG) application for interactive data analysis. It features a modern, ChatGPT-style React frontend and a Flask backend powered by HuggingFace models and FAISS for semantic search. Upload your dataset, ask questions, and get answers or data tables instantly.

---

## Features

- **Chat interface**: Ask questions about your data in natural language.
- **File upload**: Upload CSV, Excel, JSON, or Parquet files.
- **RAG backend**: Combines semantic search (FAISS + Sentence Transformers) with an instruction-following LLM (Flan-T5).
- **Table display**: See sample data, filtered rows, or specific records as tables in the chat.
- **Mono dark/light theme**: Modern, accessible UI with theme toggle.
- **Industry-ready prompts**: Context-rich, robust backend logic for accurate answers.

---

## Quickstart

### 1. Backend (Flask)

```bash
cd backend
pip install -r requirements.txt
python server.py
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

---

## Usage

1. Upload your dataset using the file uploader.
2. Ask questions like:
   - "How many rows are in the dataset?"
   - "Show me some sample data"
   - "Display the first 3 rows"
   - "Show me the rows with country as Norway"
   - "Summarise the data"
3. If the answer includes a table, it will be rendered in the chat. Otherwise, you'll see a text response.

---

## Example Screenshots

<!--
Paste screenshots below to show:
- Chat interface with table output
- File upload and chat flow
-->

![File upload](./backend/screenshots/pic1.jpg)

![Chat](./backend/screenshots/pic2.jpg)

---

## Project Structure

```
DataCopilot/
├── backend/
│   └── server.py
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── MessageList.jsx
│   │   │   ├── TableDisplay.jsx
│   │   │   └── ...
│   └── ...
└── ...
```

---

## Tech Stack

- **Backend**: Flask, HuggingFace Transformers, SentenceTransformers, FAISS, Pandas
- **Frontend**: React, Vite, Tailwind CSS, shadcn/ui

---

## Customization & Extending

- Add more prompt templates or fallback logic in `server.py` for industry-specific Q&A.
- Extend table rendering or add chart support in the frontend.

---

## License

MIT
