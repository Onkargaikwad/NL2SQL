
import React, { useState, useEffect } from 'react';
import { DatabaseSchema, Message } from './types';
import { SAMPLE_SCHEMAS } from './constants';
import { generateQuery, executeQuerySimulation } from './services/deepseekService';
import Sidebar from './components/Sidebar';
import ChatWindow from './components/ChatWindow';
import SchemaView from './components/SchemaView';
import ConnectionModal from './components/ConnectionModal';

const App: React.FC = () => {
  const [userSchemas, setUserSchemas] = useState<DatabaseSchema[]>(() => {
    const saved = localStorage.getItem('querymind_user_schemas');
    return saved ? JSON.parse(saved) : [];
  });

  const allSchemas = [...SAMPLE_SCHEMAS, ...userSchemas];
  const [activeSchema, setActiveSchema] = useState<DatabaseSchema>(allSchemas[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Hello! I can help you translate natural language into database queries. Create a new connection to your localhost or remote database to get started.',
      timestamp: Date.now()
    }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [view, setView] = useState<'chat' | 'schema'>('chat');

  useEffect(() => {
    localStorage.setItem('querymind_user_schemas', JSON.stringify(userSchemas));
  }, [userSchemas]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsProcessing(true);

    try {
      // Generate the query and execute on Oracle via FastAPI backend
      const result = await generateQuery(text, activeSchema);

      // The FastAPI backend now returns results directly
      const queryResults = result.results || [];

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.answer,
        query: result.query,
        explanation: result.explanation,
        results: queryResults,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm sorry, I encountered an error. Please make sure the FastAPI backend is running on http://localhost:8000",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const updateSchema = (schema: DatabaseSchema) => {
    setActiveSchema(schema);
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Switched context to ${schema.name} (${schema.dialect}). I am ready to analyze your tables.`,
        timestamp: Date.now()
      }
    ]);
  };

  const handleAddSchema = (newSchema: DatabaseSchema) => {
    setUserSchemas(prev => [...prev, newSchema]);
    setActiveSchema(newSchema);
    setIsModalOpen(false);
    setView('chat');
  };

  const handleDeleteSchema = (id: string) => {
    const updatedUserSchemas = userSchemas.filter(s => s.id !== id);
    setUserSchemas(updatedUserSchemas);

    // If we deleted the active schema, switch to the first available one
    if (activeSchema.id === id) {
      const allRemaining = [...SAMPLE_SCHEMAS, ...updatedUserSchemas];
      setActiveSchema(allRemaining[0]);
    }
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 text-slate-200 overflow-hidden">
      <Sidebar
        currentSchema={activeSchema}
        userSchemas={userSchemas}
        onSchemaChange={updateSchema}
        onDeleteSchema={handleDeleteSchema}
        onNewConnection={() => setIsModalOpen(true)}
      />

      <main className="flex-1 flex flex-col relative h-full">
        <header className="flex items-center justify-between px-8 py-5 border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl">
          <div className="flex flex-col">
            <h1 className="text-xl font-bold text-white flex items-center gap-3">
              <span className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl shadow-lg shadow-blue-900/20">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7c-2 0-3 1-3 3z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 7c0 2 1 3 3 3h10c2 0 3-1 3-3" />
                </svg>
              </span>
              QueryMind Studio
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full animate-pulse ${activeSchema.status === 'Connected' ? 'bg-emerald-500' : 'bg-slate-600'}`}></span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
                  {activeSchema.dialect}
                </span>
              </div>
            </h1>
          </div>

          <div className="flex bg-slate-800/50 p-1 rounded-xl border border-slate-700/50">
            <button
              onClick={() => setView('chat')}
              className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${view === 'chat' ? 'bg-slate-700 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Console
            </button>
            <button
              onClick={() => setView('schema')}
              className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${view === 'schema' ? 'bg-slate-700 text-white shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Schema
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-hidden relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(37,99,235,0.08),transparent)] pointer-events-none"></div>
          {view === 'chat' ? (
            <ChatWindow
              messages={messages}
              onSendMessage={handleSendMessage}
              isProcessing={isProcessing}
            />
          ) : (
            <SchemaView schema={activeSchema} onUpdate={setActiveSchema} />
          )}
        </div>
      </main>

      {isModalOpen && (
        <ConnectionModal
          onClose={() => setIsModalOpen(false)}
          onSave={handleAddSchema}
        />
      )}
    </div>
  );
};

export default App;
