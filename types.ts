
export enum DatabaseType {
  POSTGRESQL = 'PostgreSQL',
  MYSQL = 'MySQL',
  SQLITE = 'SQLite',
  MONGODB = 'MongoDB',
  ORACLE = 'Oracle',
  SQLSERVER = 'SQL Server',
  REDIS = 'Redis'
}

export interface ConnectionConfig {
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  databaseName?: string;
  useProxy?: boolean;
}

export interface SchemaField {
  name: string;
  type: string;
  description?: string;
  isPrimary?: boolean;
}

export interface TableOrCollection {
  name: string;
  fields: SchemaField[];
}

export interface DatabaseSchema {
  id: string;
  name: string;
  dialect: DatabaseType;
  items: TableOrCollection[];
  connection?: ConnectionConfig;
  status?: 'Connected' | 'Disconnected' | 'Error';
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  answer?: string;
  query?: string;
  explanation?: string;
  timestamp: number;
  results?: any[]; // Simulated query results
}

export interface QueryGenerationResult {
  answer: string;
  query: string;
  explanation: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  results?: any[]; // Query execution results from Oracle database
}
