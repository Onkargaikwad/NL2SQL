"""
FastAPI Backend - LangChain NL2SQL with Oracle
===============================================

Run this file to start the API server on localhost:8000

Usage: python backend.py
Or: uvicorn backend:app --reload --host 0.0.0.0 --port 8000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Dict, Any
import oracledb
import traceback
import uvicorn
import requests
import json
import re

# ============================================================================
# FASTAPI APP SETUP
# ============================================================================

app = FastAPI(
    title="NL2SQL API - FREE with Ollama",
    description="Natural Language to SQL with Ollama + Qwen2.5-Coder + Oracle (No API Costs!)",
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

# Oracle Database Configuration
ORACLE_CONFIG = {
    "user": "nl2sql",           # Connection name: nl2sql
    "password": "nl2sql123",     # Password: nl2sql123
    "host": "localhost",         # Hostname: localhost
    "port": 1521,                # Port: 1521
    "service_name": "XEPDB1"     # Service name: XEPDB1
}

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
    id: str = "oracle-live"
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

class ChatResponse(BaseModel):
    query: str
    explanation: str
    riskLevel: str
    results: List[Dict[str, Any]]

# ============================================================================
# GLOBAL SCHEMA (will be discovered on startup)
# ============================================================================

CURRENT_SCHEMA = DatabaseSchemaModel(
    id="oracle-live",
    name="Oracle XEPDB1",
    dialect="Oracle",
    items=[
        DatabaseTable(
            name="EMPLOYEES",
            fields=[
                DatabaseField(name="EMPLOYEE_ID", type="NUMBER", is_primary=True),
                DatabaseField(name="EMPLOYEE_NAME", type="VARCHAR2(100)"),
                DatabaseField(name="DEPARTMENT", type="VARCHAR2(50)"),
                DatabaseField(name="JOB_TITLE", type="VARCHAR2(50)"),
                DatabaseField(name="SALARY", type="NUMBER(10,2)"),
                DatabaseField(name="HIRE_DATE", type="DATE"),
                DatabaseField(name="LOCATION", type="VARCHAR2(50)"),
            ]
        )
    ],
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
    
    # Create prompt for Qwen2.5-Coder
    prompt = f"""You are an expert Oracle Database Administrator and SQL developer.

DATABASE SCHEMA:
{schema_info}

USER QUESTION: {natural_language_query}

TASK: Convert the user's question into a valid Oracle SQL query.

RULES:
1. Use ONLY the exact table and column names from the schema above
2. Use Oracle SQL syntax (VARCHAR2, NUMBER, ROWNUM, etc.)
3. Generate safe, optimized queries
4. For SELECT queries, risk level is "Low"
5. For INSERT/UPDATE queries, risk level is "Medium"  
6. For DELETE/DROP/TRUNCATE queries, risk level is "High"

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
            query=f"SELECT * FROM {schema.items[0].name if schema.items else 'DUAL'} WHERE ROWNUM <= 10",
            explanation="Could not parse model response. Showing first 10 records.",
            riskLevel="Low"
        )
    
    except Exception as e:
        print(f"Query generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate query: {str(e)}")

# ============================================================================
# ORACLE DATABASE FUNCTIONS
# ============================================================================

def get_oracle_connection():
    """Create Oracle database connection"""
    dsn = f"{ORACLE_CONFIG['host']}:{ORACLE_CONFIG['port']}/{ORACLE_CONFIG['service_name']}"
    return oracledb.connect(
        user=ORACLE_CONFIG['user'],
        password=ORACLE_CONFIG['password'],
        dsn=dsn
    )

def execute_query_on_oracle(sql_query: str) -> List[Dict[str, Any]]:
    """Execute SQL query on Oracle and return results"""
    connection = None
    cursor = None
    
    try:
        connection = get_oracle_connection()
        cursor = connection.cursor()
        cursor.execute(sql_query)
        
        if cursor.description:
            columns = [col[0] for col in cursor.description]
            rows = cursor.fetchall()
            
            # Convert rows to list of dicts for JSON response
            results = []
            for row in rows:
                row_dict = {}
                for i, col in enumerate(columns):
                    value = row[i]
                    # Convert Oracle types to JSON-serializable types
                    if value is None:
                        row_dict[col] = None
                    else:
                        row_dict[col] = str(value)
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

def discover_schema_from_oracle() -> DatabaseSchemaModel:
    """Discover actual schema from Oracle database"""
    
    try:
        connection = get_oracle_connection()
        cursor = connection.cursor()
        
        # Get all tables
        cursor.execute("SELECT TABLE_NAME FROM USER_TABLES ORDER BY TABLE_NAME")
        table_names = [row[0] for row in cursor.fetchall()]
        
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
                    DATA_TYPE || 
                    CASE 
                        WHEN DATA_TYPE IN ('VARCHAR2', 'CHAR') THEN '(' || DATA_LENGTH || ')'
                        WHEN DATA_TYPE = 'NUMBER' AND DATA_PRECISION IS NOT NULL 
                            THEN '(' || DATA_PRECISION || 
                                 CASE WHEN DATA_SCALE > 0 THEN ',' || DATA_SCALE ELSE '' END || ')'
                        ELSE ''
                    END as FULL_TYPE
                FROM USER_TAB_COLUMNS
                WHERE TABLE_NAME = :table_name
                ORDER BY COLUMN_ID
            """, table_name=table_name)
            
            columns = cursor.fetchall()
            
            # Get primary key columns
            cursor.execute("""
                SELECT COLUMN_NAME
                FROM USER_CONS_COLUMNS
                WHERE CONSTRAINT_NAME IN (
                    SELECT CONSTRAINT_NAME
                    FROM USER_CONSTRAINTS
                    WHERE TABLE_NAME = :table_name
                    AND CONSTRAINT_TYPE = 'P'
                )
            """, table_name=table_name)
            
            pk_columns = [row[0] for row in cursor.fetchall()]
            
            fields = [
                DatabaseField(name=col[0], type=col[1], is_primary=(col[0] in pk_columns))
                for col in columns
            ]
            
            tables.append(DatabaseTable(name=table_name, fields=fields))
        
        cursor.close()
        connection.close()
        
        return DatabaseSchemaModel(
            id="oracle-live",
            name=f"Oracle {ORACLE_CONFIG['service_name']}",
            dialect="Oracle",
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
        "message": "NL2SQL API with LangChain + DeepSeek V3 + Oracle",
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
        
        # Step 1: Generate SQL using DeepSeek V3
        result = generate_sql_query(request.message, schema)
        
        # Step 2: Execute on Oracle database
        query_results = execute_query_on_oracle(result.query)
        
        # Return in the format the frontend expects
        return {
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

@app.get("/api/test-connection")
async def test_connection():
    """Test Oracle database connection"""
    try:
        connection = get_oracle_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT BANNER FROM V$VERSION WHERE ROWNUM = 1")
        version = cursor.fetchone()[0]
        cursor.close()
        connection.close()
        
        return {
            "success": True,
            "message": f"Connected to Oracle: {ORACLE_CONFIG['host']}:{ORACLE_CONFIG['port']}/{ORACLE_CONFIG['service_name']}",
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
    """Discover schema from Oracle database"""
    global CURRENT_SCHEMA
    try:
        CURRENT_SCHEMA = discover_schema_from_oracle()
        return CURRENT_SCHEMA
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ============================================================================
# STARTUP EVENT
# ============================================================================

@app.on_event("startup")
async def startup_event():
    """Initialize: Test Ollama connection and discover Oracle schema"""
    global CURRENT_SCHEMA
    print("\n" + "=" * 80)
    print("🚀 Starting NL2SQL with FREE Local LLM (Ollama + GPU)")
    print("=" * 80)
    print(f"\n✅ Server: http://localhost:8000")
    print(f"✅ API Docs: http://localhost:8000/docs")
    print(f"✅ Model: {OLLAMA_MODEL} (FREE - No API costs!)")
    print(f"✅ Running on: GPU Server")
    print(f"✅ Oracle: {ORACLE_CONFIG['host']}:{ORACLE_CONFIG['port']}/{ORACLE_CONFIG['service_name']}")
    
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
    
    # Discover Oracle schema
    print(f"\n📋 Discovering schema from Oracle...")
    try:
        CURRENT_SCHEMA = discover_schema_from_oracle()
        print(f"✅ Found {len(CURRENT_SCHEMA.items)} table(s)")
        if len(CURRENT_SCHEMA.items) <= 5:
            print(f"✅ Tables: {', '.join([t.name for t in CURRENT_SCHEMA.items])}")
    except Exception as e:
        print(f"⚠️  Schema discovery: {str(e)}")
        print("⚠️  Using default EMPLOYEES schema")
    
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
