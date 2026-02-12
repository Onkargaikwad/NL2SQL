"""
FastAPI Backend - Ollama NL2SQL with MySQL
===============================================

Run this file to start the API server on localhost:8000

Usage: python backend.py
Or: uvicorn backend:app --reload --host 0.0.0.0 --port 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Dict, Any
import pymysql
import traceback
import uvicorn
import requests
import json
import re
import decimal
import time

# ============================================================================
# FASTAPI APP SETUP
# ============================================================================

app = FastAPI(
    title="NL2SQL API - FREE with Ollama",
    description="Natural Language to SQL with Ollama + Qwen2.5-Coder + MySQL (No API Costs!)",
    version="2.0.0"
)

# CORS Configuration - Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# CONFIGURATION - FREE LOCAL MODEL (NO API COSTS!)
# ============================================================================

# Ollama Configuration - FREE Local AI Model
OLLAMA_BASE_URL = "http://localhost:11434"  # Default Ollama port
OLLAMA_MODEL = "qwen2.5-coder:7b-instruct"  # Specialized for SQL generation!

# MySQL Database Configuration
MYSQL_CONFIG = {
    "user": "nl2sql",            # MySQL user
    "password": "NL2SQL@Pass123", # MySQL password
    "host": "localhost",         # Hostname: localhost
    "port": 3306,                # Port: 3306
    "database": "sakila"         # Using the new sakila database
}

# Currency Exchange Rates (Base: 1 INR) - Will be updated dynamically
EXCHANGE_RATES = {}
LAST_RATES_FETCH_TIME = 0
RATES_CACHE_DURATION = 3600  # 1 hour

def fetch_exchange_rates():
    """Fetch latest exchange rates from Frankfurter API"""
    global EXCHANGE_RATES, LAST_RATES_FETCH_TIME
    
    # Check if cache is still valid
    current_time = time.time()
    if current_time - LAST_RATES_FETCH_TIME < RATES_CACHE_DURATION and EXCHANGE_RATES:
        return EXCHANGE_RATES
        
    print("🔄 Fetching latest exchange rates from Frankfurter API...")
    try:
        response = requests.get("https://api.frankfurter.app/latest?from=INR", timeout=10)
        if response.status_code == 200:
            data = response.json()
            EXCHANGE_RATES = data.get("rates", {})
            LAST_RATES_FETCH_TIME = current_time
            print(f"✅ Successfully fetched {len(EXCHANGE_RATES)} exchange rates (Date: {data.get('date')})")
            return EXCHANGE_RATES
        else:
            print(f"⚠️ Failed to fetch rates: Status {response.status_code}")
    except Exception as e:
        print(f"⚠️ Error fetching exchange rates: {str(e)}")
    
    # Fallback to hardcoded rates if API fails and cache is empty
    if not EXCHANGE_RATES:
        print("⚠️ Using fallback exchange rates")
        EXCHANGE_RATES = {
            "USD": 0.012, "EUR": 0.011, "GBP": 0.0094, "JPY": 1.83,
            "AUD": 0.018, "CAD": 0.016, "SGD": 0.016, "CHF": 0.010, "CNY": 0.086
        }
    return EXCHANGE_RATES

# ============================================================================
# PYDANTIC MODELS
# ============================================================================

class DatabaseField(BaseModel):
    name: str
    type: str
    isPrimary: bool = Field(default=False, alias="is_primary")
    description: Optional[str] = None

    class Config:
        populate_by_name = True

class DatabaseTable(BaseModel):
    name: str
    fields: List[DatabaseField]

class DatabaseSchemaModel(BaseModel):
    id: str = "mysql-live"
    name: str
    dialect: str
    items: List[DatabaseTable]
    status: str = "Connected"

class QueryGenerationResult(BaseModel):
    query: str = Field(description="The generated SQL query")
    explanation: str = Field(description="Human-readable explanation")
    riskLevel: Literal["Low", "Medium", "High"] = Field(description="Risk level")

class ChatRequest(BaseModel):
    message: str
    schema: Optional[Dict[str, Any]] = None

class RawQueryRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    answer: str
    query: str
    explanation: str
    riskLevel: str
    results: List[Dict[str, Any]]

# ============================================================================
# GLOBAL SCHEMA (will be discovered on startup)
# ============================================================================

CURRENT_SCHEMA = DatabaseSchemaModel(
    id="mysql-live",
    name="MySQL Database",
    dialect="MySQL",
    items=[],
    status="Connected"
)

# ============================================================================
# OLLAMA LOCAL LLM FUNCTIONS (FREE - NO API COSTS!)
# ============================================================================

def call_ollama(prompt: str, model: str = OLLAMA_MODEL) -> str:
    """
    Call Ollama local LLM running on GPU server
    
    Args:
        prompt: The prompt to send to the model
        model: Model name (default: qwen2.5-coder:7b-instruct)
    
    Returns:
        str: Model response
    """
    try:
        response = requests.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={
                "model": model,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.1,
                    "top_p": 0.9,
                }
            },
            timeout=60  # 60 second timeout for complex queries
        )
        
        if response.status_code != 200:
            raise Exception(f"Ollama returned status {response.status_code}: {response.text}")
        
        return response.json()["response"]
        
    except requests.exceptions.ConnectionError:
        raise Exception(
            f"Cannot connect to Ollama at {OLLAMA_BASE_URL}. "
            f"Make sure Ollama is running: ollama serve"
        )
    except Exception as e:
        raise Exception(f"Ollama error: {str(e)}")

def generate_sql_query(natural_language_query: str, schema: DatabaseSchemaModel) -> QueryGenerationResult:
    """
    Generate SQL query from natural language using Ollama + Qwen2.5-Coder
    
    Args:
        natural_language_query: User's question in plain English
        schema: Database schema information
    
    Returns:
        QueryGenerationResult with SQL, explanation, and risk level
    """
    
    # Build schema information
    schema_info = "\n".join([
        f"Table: {table.name}\n  Columns: " + 
        ", ".join([f"{field.name} ({field.type})" for field in table.fields])
        for table in schema.items
    ])
    
    # Ensure exchange rates are fresh
    rates = fetch_exchange_rates()
    
    # Create prompt for Qwen2.5-Coder
    prompt = f"""You are an expert MySQL Database Administrator and SQL developer.

DATABASE SCHEMA:
{schema_info}

USER QUESTION: {natural_language_query}

TASK: Convert the user's question into a valid MySQL query.

CURRENCY CONVERSION RULES:
1. If the user mentions ANY currency other than INR (e.g., USD, EUR, GBP), you MUST apply the conversion rate in the SQL query for any monetary columns (like 'amount', 'price', 'rental_rate', 'replacement_cost').
2. Use these REAL-TIME rates (Base 1 INR):
{json.dumps(rates, indent=2)}
- Example for SELECT: amount * {rates.get('USD', 0.012)} AS amount_usd
- Example for WHERE: amount * {rates.get('USD', 0.012)} BETWEEN 5 AND 10
- Example for ORDER BY: amount * {rates.get('USD', 0.012)} DESC

RULES:
1. Use ONLY the exact table and column names from the schema above
2. Use MySQL syntax (VARCHAR, INT, DECIMAL, LIMIT, etc.)
3. Generate safe, optimized queries
4. For SELECT queries, risk level is "Low"
5. For INSERT/UPDATE queries, risk level is "Medium"  
6. For DELETE/DROP/TRUNCATE queries, risk level is "High"
7. IMPORTANT: MySQL is running with 'ONLY_FULL_GROUP_BY'. When using GROUP BY, you MUST include ALL non-aggregated columns from the SELECT list in the GROUP BY clause.
8. IMPORTANT: For UPDATE/DELETE filters on strings (like names), use 'LIKE' with '%' (e.g., WHERE first_name LIKE '%Sures%') to ensure matches even if the user provides a partial or slightly misspelled name.
9. If the user asks to update or delete data, ensure the WHERE clause is specific enough to target the right row but flexible enough to handle minor spelling differences.

OUTPUT FORMAT: Return ONLY a valid JSON object (no markdown, no code blocks, no explanation before/after):
{{
  "query": "SELECT * FROM ...",
  "explanation": "This query retrieves...",
  "riskLevel": "Low"
}}

JSON OUTPUT:"""

    try:
        # Call Ollama
        response_text = call_ollama(prompt)
        
        # Extract JSON from response
        # Remove markdown code blocks if present
        response_text = re.sub(r'```json\s*', '', response_text)
        response_text = re.sub(r'```\s*$', '', response_text)
        response_text = response_text.strip()
        
        # Find JSON object
        start = response_text.find('{')
        end = response_text.rfind('}') + 1
        
        if start >= 0 and end > start:
            json_str = response_text[start:end]
            result_dict = json.loads(json_str)
            
            # Validate and create result
            return QueryGenerationResult(
                query=result_dict.get("query", "SELECT 1 FROM DUAL"),
                explanation=result_dict.get("explanation", "Query generated by AI"),
                riskLevel=result_dict.get("riskLevel", "Low")
            )
        else:
            raise ValueError("No JSON found in model response")
            
    except json.JSONDecodeError as e:
        print(f"JSON Parse Error: {str(e)}")
        print(f"Response: {response_text}")
        
        # Fallback: Try to extract query manually
        query_match = re.search(r'SELECT.*?;?$', response_text, re.IGNORECASE | re.DOTALL)
        if query_match:
            query = query_match.group(0).rstrip(';')
            return QueryGenerationResult(
                query=query,
                explanation="Query extracted from model response",
                riskLevel="Low"
            )
        
        # Last resort fallback
        return QueryGenerationResult(
            query=f"SELECT * FROM {schema.items[0].name if schema.items else 'DUAL'} LIMIT 10",
            explanation="Could not parse model response. Showing first 10 records.",
            riskLevel="Low"
        )
    
    except Exception as e:
        print(f"Query generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate query: {str(e)}")

def generate_answer_from_results(question: str, results: List[Dict[str, Any]]) -> str:
    """
    Generate a natural language answer from database results using Ollama
    """
    if not results:
        return "I couldn't find any data matching your request."
    
    # Limit results for prompt to avoid context overflow
    sample_results = results[:10]
    total_count = len(results)
    
    prompt = f"""You are a helpful database assistant.
USER QUESTION: {question}
DATABASE RESULTS (Total rows: {total_count}):
{json.dumps(sample_results, indent=2)}

TASK: Provide a concise, natural language summary of these results.
- Start with the total count if relevant (e.g., "The total number of rows are {total_count}")
- Be direct and friendly.
- Do not mention technical details like SQL or JSON.
- If the user asked for a specific currency, ensure the answer reflects that currency exactly as shown in the results (e.g., if result is 935.0, say "€935 EUR").
- Pay close attention to the decimal point and do not add extra zeros.

ANSWER:"""

    try:
        return call_ollama(prompt)
    except Exception as e:
        print(f"Answer generation error: {str(e)}")
        return f"The total number of rows are {total_count}."

# ============================================================================
# MYSQL DATABASE FUNCTIONS
# ============================================================================

def get_mysql_connection():
    """Create MySQL database connection"""
    return pymysql.connect(
        host=MYSQL_CONFIG['host'],
        port=MYSQL_CONFIG['port'],
        user=MYSQL_CONFIG['user'],
        password=MYSQL_CONFIG['password'],
        database=MYSQL_CONFIG['database'],
        cursorclass=pymysql.cursors.DictCursor
    )

def execute_query_on_mysql(sql_query: str) -> List[Dict[str, Any]]:
    """Execute SQL query on MySQL and return results"""
    connection = None
    cursor = None
    
    try:
        connection = get_mysql_connection()
        cursor = connection.cursor()
        
        # Disable ONLY_FULL_GROUP_BY for this session to handle complex AI-generated queries
        cursor.execute("SET SESSION sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''))")
        
        cursor.execute(sql_query)
        
        if cursor.description:
            # DictCursor already returns dict, but we need to convert values
            rows = cursor.fetchall()
            
            # Convert MySQL types to JSON-serializable types
            results = []
            for row in rows:
                row_dict = {}
                for key, value in row.items():
                    if value is None:
                        row_dict[key] = None
                    elif isinstance(value, (int, float, complex)):
                        row_dict[key] = value
                    elif isinstance(value, decimal.Decimal):
                        row_dict[key] = float(value)
                    else:
                        row_dict[key] = str(value)
                results.append(row_dict)
            
            return results
        else:
            connection.commit()
            return [{"message": f"{cursor.rowcount} row(s) affected"}]
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

def discover_schema_from_mysql() -> DatabaseSchemaModel:
    """Discover actual schema from MySQL database"""
    
    try:
        connection = get_mysql_connection()
        cursor = connection.cursor()
        
        # Get all tables
        cursor.execute("""
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_SCHEMA = %s 
            ORDER BY TABLE_NAME
        """, (MYSQL_CONFIG['database'],))
        table_names = [row['TABLE_NAME'] for row in cursor.fetchall()]
        
        if not table_names:
            cursor.close()
            connection.close()
            return CURRENT_SCHEMA
        
        tables = []
        
        for table_name in table_names:
            # Get columns
            cursor.execute("""
                SELECT 
                    COLUMN_NAME,
                    COLUMN_TYPE
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = %s
                AND TABLE_NAME = %s
                ORDER BY ORDINAL_POSITION
            """, (MYSQL_CONFIG['database'], table_name))
            
            columns = cursor.fetchall()
            
            # Get primary key columns
            cursor.execute("""
                SELECT COLUMN_NAME
                FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
                WHERE TABLE_SCHEMA = %s
                AND TABLE_NAME = %s
                AND CONSTRAINT_NAME = 'PRIMARY'
            """, (MYSQL_CONFIG['database'], table_name))
            
            pk_columns = [row['COLUMN_NAME'] for row in cursor.fetchall()]
            
            fields = [
                DatabaseField(name=col['COLUMN_NAME'], type=col['COLUMN_TYPE'], is_primary=(col['COLUMN_NAME'] in pk_columns))
                for col in columns
            ]
            
            tables.append(DatabaseTable(name=table_name, fields=fields))
        
        cursor.close()
        connection.close()
        
        return DatabaseSchemaModel(
            id="mysql-live",
            name=f"MySQL {MYSQL_CONFIG['database']}",
            dialect="MySQL",
            items=tables,
            status="Connected"
        )
        
    except Exception as e:
        print(f"Error discovering schema: {str(e)}")
        return CURRENT_SCHEMA

# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.get("/")
async def root():
    """Root endpoint - API info"""
    return {
        "message": "NL2SQL API with LangChain + Qwen2.5-Coder + MySQL",
        "version": "1.0.0",
        "endpoints": {
            "chat": "/api/chat",
            "test": "/api/test-connection",
            "schema": "/api/schema"
        }
    }

@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Main chat endpoint - Convert natural language to SQL and execute
    """
    try:
        if not request.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty")
        
        # Use provided schema or current global schema
        schema = CURRENT_SCHEMA
        if request.schema:
            # Convert dict to schema model if provided
            schema = DatabaseSchemaModel(**request.schema)
        
        # Step 1: Generate SQL using Ollama + Qwen2.5-Coder
        result = generate_sql_query(request.message, schema)
        
        # Step 2: Execute on MySQL database
        query_results = execute_query_on_mysql(result.query)
        
        # Step 3: Generate natural language answer
        answer = generate_answer_from_results(request.message, query_results)
        
        # Return in the format the frontend expects
        return {
            "answer": answer,
            "query": result.query,
            "explanation": result.explanation,
            "riskLevel": result.riskLevel,
            "results": query_results
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in chat endpoint: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/execute-raw")
async def execute_raw(request: RawQueryRequest):
    """
    Execute a raw SQL query directly on the database
    """
    try:
        if not request.query.strip():
            raise HTTPException(status_code=400, detail="Query cannot be empty")
        
        # Execute on MySQL database
        query_results = execute_query_on_mysql(request.query)
        
        return {
            "success": True,
            "query": request.query,
            "results": query_results
        }
        
    except Exception as e:
        print(f"Error in execute-raw endpoint: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/test-connection")
async def test_connection():
    """Test MySQL database connection"""
    try:
        connection = get_mysql_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT VERSION()")
        version = cursor.fetchone()['VERSION()']
        cursor.close()
        connection.close()
        
        return {
            "success": True,
            "message": f"Connected to MySQL: {MYSQL_CONFIG['host']}:{MYSQL_CONFIG['port']}/{MYSQL_CONFIG['database']}",
            "version": version
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/schema", response_model=DatabaseSchemaModel)
async def get_schema():
    """Get current database schema"""
    return CURRENT_SCHEMA

@app.get("/api/discover-schema", response_model=DatabaseSchemaModel)
async def discover_schema():
    """Discover schema from MySQL database"""
    global CURRENT_SCHEMA
    try:
        CURRENT_SCHEMA = discover_schema_from_mysql()
        return CURRENT_SCHEMA
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# STARTUP EVENT
# ============================================================================

@app.on_event("startup")
async def startup_event():
    """Initialize: Test Ollama connection and discover MySQL schema"""
    global CURRENT_SCHEMA
    print("\n" + "=" * 80)
    print("🚀 Starting NL2SQL with FREE Local LLM (Ollama + GPU)")
    print("=" * 80)
    print(f"\n✅ Server: http://localhost:8000")
    print(f"✅ API Docs: http://localhost:8000/docs")
    print(f"✅ Model: {OLLAMA_MODEL} (FREE - No API costs!)")
    print(f"✅ Running on: GPU Server")
    print(f"✅ MySQL: {MYSQL_CONFIG['host']}:{MYSQL_CONFIG['port']}/{MYSQL_CONFIG['database']}")
    
    # Test Ollama connection
    print(f"\n🔍 Testing Ollama connection...")
    try:
        test_response = requests.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=5)
        if test_response.status_code == 200:
            models = test_response.json().get("models", [])
            model_names = [m.get("name", "") for m in models]
            
            if OLLAMA_MODEL in model_names or any(OLLAMA_MODEL.startswith(m.split(":")[0]) for m in model_names):
                print(f"✅ Ollama is running with {OLLAMA_MODEL}")
            else:
                print(f"⚠️  Model {OLLAMA_MODEL} not found. Available: {', '.join(model_names)}")
                print(f"⚠️  Run: ollama pull {OLLAMA_MODEL}")
        else:
            print(f"⚠️  Ollama responded with status {test_response.status_code}")
    except requests.exceptions.ConnectionError:
        print(f"❌ Cannot connect to Ollama at {OLLAMA_BASE_URL}")
        print(f"❌ Make sure Ollama is running: ollama serve")
        print(f"❌ Or update OLLAMA_BASE_URL in backend.py if using different port")
    except Exception as e:
        print(f"⚠️  Ollama test error: {str(e)}")
    
    # Discover MySQL schema
    print(f"\n📋 Discovering schema from MySQL...")
    try:
        CURRENT_SCHEMA = discover_schema_from_mysql()
        print(f"✅ Found {len(CURRENT_SCHEMA.items)} table(s)")
        if len(CURRENT_SCHEMA.items) <= 5:
            print(f"✅ Tables: {', '.join([t.name for t in CURRENT_SCHEMA.items])}")
    except Exception as e:
        print(f"⚠️  Schema discovery: {str(e)}")
        print("⚠️  Using default EMPLOYEES schema")
    
    # Fetch initial exchange rates
    fetch_exchange_rates()
    
    print("\n" + "=" * 80)
    print("🎉 Server ready! Open http://localhost:3000 to chat with your database")
    print("=" * 80 + "\n")

# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

if __name__ == "__main__":
    uvicorn.run(
        "backend:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
