import os
import pandas as pd
from flask import Flask, request, jsonify
from transformers import AutoModelForCausalLM, AutoTokenizer
import torch
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np
import json
from datetime import datetime
import hashlib

# Load smaller, faster model for better performance
model_name = "microsoft/DialoGPT-small"  # Much faster than Qwen
tokenizer = AutoTokenizer.from_pretrained(model_name)
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token
model = AutoModelForCausalLM.from_pretrained(model_name)

# Initialize sentence transformer for embeddings
embedding_model = SentenceTransformer('all-MiniLM-L6-v2')

# In-memory stores
vector_store = None
text_chunks = []
dataframes = {}
response_cache = {}  # Cache for faster responses

def generate_code_from_question(question):
    prompt = f"Write a pandas code to: {question}"
    inputs = tokenizer(prompt, return_tensors="pt")
    outputs = model.generate(**inputs, max_new_tokens=64)
    code = tokenizer.decode(outputs[0], skip_special_tokens=True)
    return code

def detect_column_types(df):
    """Enhanced column type detection including dates"""
    column_info = {}
    for col in df.columns:
        col_data = df[col]
        dtype = str(col_data.dtype)
        
        # Try to detect datetime columns
        if dtype == 'object':
            # Sample some values to check if they're dates
            sample_values = col_data.dropna().head(10)
            date_count = 0
            for val in sample_values:
                try:
                    pd.to_datetime(val)
                    date_count += 1
                except:
                    pass
            
            if date_count > len(sample_values) * 0.7:  # 70% look like dates
                column_info[col] = 'datetime'
            else:
                column_info[col] = 'categorical'
        elif dtype in ['int64', 'float64']:
            column_info[col] = 'numerical'
        else:
            column_info[col] = dtype
    
    return column_info

def dataframe_to_text_chunks(df):
    """Enhanced DataFrame to text chunks conversion with better type detection"""
    chunks = []
    
    try:
        # Get enhanced column info
        column_types = detect_column_types(df)
        
        # Dataset overview
        chunks.append(f"Dataset Overview: This dataset has {len(df)} rows and {len(df.columns)} columns. Columns are: {', '.join(df.columns)}")
        
        # Enhanced column information with better type detection
        column_info = []
        for col in df.columns:
            col_type = column_types.get(col, 'unknown')
            non_null = df[col].count()
            
            if col_type == 'numerical':
                try:
                    col_info = f"{col} (numerical): {non_null} non-null values, range from {df[col].min():.2f} to {df[col].max():.2f}, mean: {df[col].mean():.2f}"
                except:
                    col_info = f"{col} (numerical): {non_null} non-null values"
            elif col_type == 'datetime':
                col_info = f"{col} (datetime): {non_null} non-null values, temporal data"
                # Try to get date range
                try:
                    date_col = pd.to_datetime(df[col])
                    col_info += f", from {date_col.min()} to {date_col.max()}"
                except:
                    pass
            else:  # categorical
                unique_count = df[col].nunique()
                col_info = f"{col} (categorical): {non_null} non-null values, {unique_count} unique values"
            
            column_info.append(col_info)
        
        chunks.append("Column Information: " + ". ".join(column_info))
        
        # Statistical summary for numeric columns only
        numeric_cols = []
        for col, dtype in column_types.items():
            if dtype == 'numerical':
                numeric_cols.append(col)
        
        if numeric_cols:
            try:
                stats_summary = df[numeric_cols].describe()
                chunks.append(f"Numerical Statistics:\n{stats_summary.to_string()}")
            except:
                chunks.append("Numerical Statistics: Unable to generate statistics")
        
        # Sample data rows (adaptive sampling for large datasets)
        sample_size = min(5, len(df))
        if len(df) > 1000:
            # For large datasets, sample randomly
            try:
                sample_df = df.sample(n=sample_size, random_state=42)
            except:
                sample_df = df.head(sample_size)
        else:
            sample_df = df.head(sample_size)
        
        for i, (idx, row) in enumerate(sample_df.iterrows()):
            try:
                row_text = f"Sample Row {i}: " + ", ".join([f"{col}={val}" for col, val in list(row.items())[:10]])  # Limit to first 10 columns
                chunks.append(row_text)
            except:
                chunks.append(f"Sample Row {i}: Data available but could not format")
        
        # Enhanced categorical analysis
        categorical_cols = []
        for col, dtype in column_types.items():
            if dtype == 'categorical':
                categorical_cols.append(col)
        
        for col in categorical_cols[:5]:  # Limit to first 5 categorical columns
            try:
                if df[col].nunique() <= 20:  # Only for columns with reasonable number of unique values
                    top_values = df[col].value_counts().head(5)
                    chunks.append(f"Top values in {col}: " + ", ".join([f"{val}({count})" for val, count in top_values.items()]))
            except:
                pass
    
    except Exception as e:
        # Fallback to basic chunking if enhanced version fails
        chunks = []
        chunks.append(f"Dataset Overview: This dataset has {len(df)} rows and {len(df.columns)} columns. Columns are: {', '.join(df.columns)}")
        
        # Basic column info
        column_info = []
        for col in df.columns:
            dtype = str(df[col].dtype)
            non_null = df[col].count()
            column_info.append(f"{col} ({dtype}): {non_null} non-null values")
        
        chunks.append("Column Information: " + ". ".join(column_info))
        
        # Basic sample rows
        for i, row in df.head(3).iterrows():
            try:
                row_text = f"Sample Row {i}: " + str(dict(row))
                chunks.append(row_text)
            except:
                chunks.append(f"Sample Row {i}: Data available")
    
    return chunks

def create_vector_store(chunks):
    """Create FAISS vector store from text chunks with optimization for large datasets"""
    global vector_store, text_chunks
    
    if not chunks:
        return
    
    # Generate embeddings in batches for large datasets
    batch_size = 32
    all_embeddings = []
    
    for i in range(0, len(chunks), batch_size):
        batch = chunks[i:i+batch_size]
        batch_embeddings = embedding_model.encode(batch)
        all_embeddings.append(batch_embeddings)
    
    # Combine all embeddings
    embeddings = np.vstack(all_embeddings)
    
    # Create FAISS index
    dimension = embeddings.shape[1]
    vector_store = faiss.IndexFlatL2(dimension)
    vector_store.add(embeddings.astype('float32'))
    
    # Store text chunks for retrieval
    text_chunks = chunks
    
def retrieve_relevant_context(question, top_k=3):
    """Retrieve relevant context for a question with caching"""
    global vector_store, text_chunks, response_cache
    
    # Create cache key
    cache_key = hashlib.md5(question.encode()).hexdigest()
    
    # Check cache first
    if cache_key in response_cache:
        return response_cache[cache_key]
    
    if vector_store is None or not text_chunks:
        return []
    
    # Generate embedding for question
    question_embedding = embedding_model.encode([question])
    
    # Search for similar chunks
    distances, indices = vector_store.search(question_embedding.astype('float32'), top_k)
    
    # Return relevant chunks
    relevant_chunks = [text_chunks[idx] for idx in indices[0]]
    
    # Cache the result
    response_cache[cache_key] = relevant_chunks
    
    return relevant_chunks

def generate_smart_response(question, context):
    """Generate response using a faster, template-based approach with fallback to model"""
    
    # Quick template-based responses for common questions
    question_lower = question.lower()
    
    if any(keyword in question_lower for keyword in ['how many', 'count', 'number of']):
        if 'rows' in question_lower or 'records' in question_lower:
            df = dataframes.get('main')
            if df is not None:
                return f"The dataset contains {len(df)} rows/records."
    
    if any(keyword in question_lower for keyword in ['columns', 'features', 'variables']):
        df = dataframes.get('main')
        if df is not None:
            return f"The dataset has {len(df.columns)} columns: {', '.join(df.columns)}."
    
    if any(keyword in question_lower for keyword in ['missing', 'null', 'empty']):
        df = dataframes.get('main')
        if df is not None:
            missing_info = df.isnull().sum()
            missing_cols = missing_info[missing_info > 0]
            if len(missing_cols) == 0:
                return "There are no missing values in the dataset."
            else:
                return f"Missing values found in: {', '.join([f'{col} ({count})' for col, count in missing_cols.items()])}."
    
    # Fallback to model-based generation for complex questions
    try:
        context_text = "\n".join(context) if context else "No specific context found."
        enhanced_prompt = f"Based on this data context: {context_text}\n\nUser question: {question}\n\nProvide a brief, helpful answer:"
        
        inputs = tokenizer(enhanced_prompt, return_tensors="pt", max_length=512, truncation=True)
        outputs = model.generate(**inputs, max_new_tokens=100, temperature=0.7, do_sample=True)
        response = tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        # Extract the answer part
        if "Provide a brief, helpful answer:" in response:
            answer = response.split("Provide a brief, helpful answer:")[-1].strip()
        else:
            answer = response.strip()
            
        return answer
    except Exception as e:
        # Final fallback: use context directly
        if context:
            return f"Based on the data: {context[0][:200]}..."
        return "I couldn't generate a response. Please try rephrasing your question."

app = Flask(__name__)

# In-memory store for datasets

@app.route('/ping', methods=['GET'])
def ping():
    return jsonify({"message": "pong"}), 200


@app.route('/upload', methods=['POST'])
def upload_dataset():
    print("request.files keys:", request.files.keys())  # debug log

    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({"error": "Empty filename"}), 400

    # Get file extension
    ext = os.path.splitext(file.filename)[1].lower()

    try:
        if ext == ".csv":
            try:
                df = pd.read_csv(file, encoding="utf-8")
            except UnicodeDecodeError:
                file.seek(0)
                df = pd.read_csv(file, encoding="latin1")
        elif ext in [".xls", ".xlsx"]:
            df = pd.read_excel(file)
        elif ext == ".json":
            df = pd.read_json(file)
        elif ext == ".parquet":
            df = pd.read_parquet(file)
        else:
            return jsonify({"error": f"Unsupported file type: {ext}"}), 400

        # Store in memory
        dataframes['main'] = df
        
        # Create vector store for RAG
        chunks = dataframe_to_text_chunks(df)
        create_vector_store(chunks)

        return jsonify({
            "message": f"Dataset ({ext}) uploaded successfully",
            "rows": len(df),
            "columns": df.columns.tolist()
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/preview', methods=['GET'])
def preview_dataset():
    if 'main' not in dataframes:
        return jsonify({"error": "No dataset uploaded"}), 400

    df = dataframes['main']
    n = 5 if len(df) > 5 else len(df)  # choose number of rows dynamically

    preview_data = df.head(n).to_dict(orient="records")

    return jsonify({
        "preview": preview_data,
        "rows": len(df),
        "columns": df.columns.tolist()
    }), 200



# Endpoint to handle natural language questions
@app.route('/ask', methods=['POST'])
def ask_question():
    if 'main' not in dataframes:
        return jsonify({"error": "No dataset uploaded"}), 400

    data = request.get_json()
    if not data or 'question' not in data:
        return jsonify({"error": "No question provided"}), 400

    question = data['question']
    df = dataframes['main']
    
    try:
        # Retrieve relevant context using RAG
        relevant_context = retrieve_relevant_context(question)
        
        # Generate smart response using faster approach
        answer = generate_smart_response(question, relevant_context)
        
        return jsonify({
            "answer": answer,
            "context": relevant_context,
            "question": question,
            "cached": question in [hashlib.md5(q.encode()).hexdigest() for q in response_cache.keys()]
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
