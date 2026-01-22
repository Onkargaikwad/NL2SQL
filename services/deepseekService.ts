import { DatabaseSchema, QueryGenerationResult, TableOrCollection, DatabaseType } from "../types";

// FastAPI Backend Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

/**
 * Helper function to make API calls to FastAPI backend
 */
async function apiCall<T>(endpoint: string, method: string = "GET", body?: any): Promise<T> {
  const options: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Generates a SQL query from natural language using FastAPI backend
 */
export const generateQuery = async (
  prompt: string,
  schema: DatabaseSchema
): Promise<QueryGenerationResult> => {
  try {
    const response = await apiCall<QueryGenerationResult>("/api/chat", "POST", {
      message: prompt,
      schema: schema,
    });

    return response;
  } catch (error) {
    console.error("API Error:", error);
    throw new Error("Failed to generate query. Please check if the backend is running.");
  }
};

/**
 * Fetch schema from Oracle database via FastAPI backend
 */
export const fetchSchemaFromDatabase = async (
  dialect: DatabaseType
): Promise<TableOrCollection[]> => {
  try {
    const response = await apiCall<{ items: TableOrCollection[] }>("/api/discover-schema", "GET");
    return response.items;
  } catch (error) {
    console.error("Schema discovery error:", error);
    // Fallback to default schema
    return [
      {
        name: "EMPLOYEES",
        fields: [
          { name: "EMPLOYEE_ID", type: "NUMBER", isPrimary: true },
          { name: "EMPLOYEE_NAME", type: "VARCHAR2(100)" },
          { name: "DEPARTMENT", type: "VARCHAR2(50)" },
          { name: "JOB_TITLE", type: "VARCHAR2(50)" },
          { name: "SALARY", type: "NUMBER(10,2)" },
          { name: "HIRE_DATE", type: "DATE" },
          { name: "LOCATION", type: "VARCHAR2(50)" },
        ],
      },
    ];
  }
};

/**
 * Execute query on Oracle database via FastAPI backend
 * Note: This is now handled by generateQuery endpoint which returns both SQL and results
 * This function is kept for compatibility with existing code
 */
export const executeQuerySimulation = async (query: string): Promise<any[]> => {
  // The actual execution is done in the /api/chat endpoint
  // This function is now just a pass-through for compatibility
  // Results are returned directly from generateQuery
  return [];
};

/**
 * Parses raw SQL DDL into structured tables
 * Note: DDL parsing should be done via the schema discovery endpoint
 */
export const parseSchemaFromSQL = async (
  sql: string,
  dialect: DatabaseType
): Promise<TableOrCollection[]> => {
  // For now, recommend using the auto-discovery feature instead
  console.warn("DDL parsing not yet implemented. Use 'Test Connection' to auto-discover schema.");
  return [];
};

