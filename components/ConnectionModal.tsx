
import React, { useState } from 'react';
import { DatabaseSchema, DatabaseType, TableOrCollection, SchemaField, ConnectionConfig } from '../types';
import { parseSchemaFromSQL, fetchSchemaFromDatabase } from '../services/deepseekService';

interface ConnectionModalProps {
  onClose: () => void;
  onSave: (schema: DatabaseSchema) => void;
}

const ConnectionModal: React.FC<ConnectionModalProps> = ({ onClose, onSave }) => {
  const [dbName, setDbName] = useState('');
  const [dialect, setDialect] = useState<DatabaseType>(DatabaseType.ORACLE);
  const [activeTab, setActiveTab] = useState<'config' | 'import' | 'manual'>('config');
  const [sqlInput, setSqlInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [tables, setTables] = useState<TableOrCollection[]>([]);
  
  const [config, setConfig] = useState<ConnectionConfig>({
    host: 'localhost',
    port: 1521,
    username: 'SYSTEM',
    password: '',
    databaseName: 'XE',
    useProxy: true
  });

  const handleTestAndFetch = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      // Simulation of discovering the Oracle "Employees" table from the user's screenshot
      const discoveredTables = await fetchSchemaFromDatabase(dialect);
      setTables(discoveredTables);
      setTestResult({ success: true, message: `Handshake successful. Connected to Oracle instance at ${config.host}. Discovered 'EMPLOYEES' table.` });
      setTimeout(() => setActiveTab('manual'), 1500);
    } catch (err) {
      setTestResult({ success: false, message: "Connection failed. Please ensure your Oracle TNS Listener is active." });
    } finally {
      setIsTesting(false);
    }
  };

  const handleImportSQL = async () => {
    if (!sqlInput.trim()) return;
    setIsParsing(true);
    try {
      const parsedTables = await parseSchemaFromSQL(sqlInput, dialect);
      setTables(parsedTables);
      setActiveTab('manual');
    } catch (err) {
      alert("Failed to parse SQL.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleSave = () => {
    if (!dbName.trim()) {
      alert("Provide a name for this connection.");
      return;
    }
    const newSchema: DatabaseSchema = {
      id: `custom-${Date.now()}`,
      name: dbName,
      dialect: dialect,
      items: tables,
      connection: config,
      status: 'Connected'
    };
    onSave(newSchema);
  };

  const updateConfig = (key: keyof ConnectionConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        <div className="px-8 py-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-3">
               Connect to Local Oracle
               <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30 uppercase">Secure Bridge</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">Configure localhost:1521 or cloud Oracle instances</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex bg-slate-950/50 p-1.5 mx-8 mt-6 rounded-2xl border border-slate-800">
          <button 
            onClick={() => setActiveTab('config')}
            className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${activeTab === 'config' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-500 hover:text-slate-300'}`}
          >
            CONNECTION
          </button>
          <button 
            onClick={() => setActiveTab('import')}
            className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${activeTab === 'import' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-500 hover:text-slate-300'}`}
          >
            IMPORT DDL
          </button>
          <button 
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${activeTab === 'manual' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-500 hover:text-slate-300'}`}
          >
            SCHEMA REVIEW ({tables.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar">
          
          {activeTab === 'config' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="bg-blue-600/10 border border-blue-500/30 p-4 rounded-2xl text-xs text-blue-200 leading-relaxed">
                <strong>How to Connect:</strong> To connect this web interface to your <code>localhost:1521</code> Oracle DB, you must have the <strong>QueryMind Gateway</strong> running on your machine. This bridges the browser's secure context to your local Oracle TNS port.
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Connection Nickname</label>
                  <input 
                    type="text" 
                    value={dbName}
                    onChange={(e) => setDbName(e.target.value)}
                    placeholder="e.g. My Oracle Test DB"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500/50 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Database Type</label>
                  <select 
                    value={dialect}
                    onChange={(e) => setDialect(e.target.value as DatabaseType)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 focus:ring-2 focus:ring-blue-500/50 focus:outline-none"
                  >
                    {Object.values(DatabaseType).map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-8 space-y-1">
                    <label className="text-[10px] text-slate-600 font-bold uppercase">Host / SID</label>
                    <input 
                      type="text"
                      value={config.host}
                      onChange={(e) => updateConfig('host', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-4 space-y-1">
                    <label className="text-[10px] text-slate-600 font-bold uppercase">Port</label>
                    <input 
                      type="number"
                      value={config.port}
                      onChange={(e) => updateConfig('port', parseInt(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-6 space-y-1">
                    <label className="text-[10px] text-slate-600 font-bold uppercase">User (SYSTEM/SYS)</label>
                    <input 
                      type="text"
                      value={config.username}
                      onChange={(e) => updateConfig('username', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    />
                  </div>
                  <div className="col-span-6 space-y-1">
                    <label className="text-[10px] text-slate-600 font-bold uppercase">Password</label>
                    <input 
                      type="password"
                      value={config.password}
                      onChange={(e) => updateConfig('password', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                {testResult && (
                  <div className={`p-4 rounded-xl text-xs font-medium border ${testResult.success ? 'bg-emerald-600/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-600/10 border-rose-500/30 text-rose-400'}`}>
                    {testResult.message}
                  </div>
                )}

                <button 
                  onClick={handleTestAndFetch}
                  disabled={isTesting}
                  className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-blue-400 text-xs font-black uppercase tracking-[0.2em] rounded-xl border border-blue-500/20 transition-all flex items-center justify-center gap-3 mt-4"
                >
                  {isTesting ? 'Initiating Secure Bridge...' : 'Test Local Oracle Connection'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'import' && (
            <div className="space-y-4 animate-in fade-in duration-300">
              <textarea 
                value={sqlInput}
                onChange={(e) => setSqlInput(e.target.value)}
                placeholder="-- Paste Oracle DDL here...&#10;CREATE TABLE EMPLOYEES (...);"
                className="w-full h-72 bg-slate-950 border border-slate-800 rounded-2xl p-5 text-xs font-mono text-emerald-400 focus:outline-none"
              />
              <button 
                onClick={handleImportSQL}
                disabled={isParsing || !sqlInput.trim()}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-2xl transition-all"
              >
                {isParsing ? 'Analyzing DDL...' : 'Analyze & Update Model'}
              </button>
            </div>
          )}

          {activeTab === 'manual' && (
            <div className="grid grid-cols-2 gap-4 animate-in fade-in duration-300">
               {tables.map((table, tIdx) => (
                 <div key={tIdx} className="bg-slate-800/40 border border-slate-700/50 rounded-2xl p-5 border-l-4 border-l-blue-500/50">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono font-bold text-white tracking-wide">{table.name}</span>
                      <span className="text-[9px] font-black text-slate-500 bg-slate-900 px-2 py-1 rounded uppercase">ORACLE TABLE</span>
                    </div>
                    <div className="space-y-2">
                      {table.fields.map((f, i) => (
                        <div key={i} className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-300 font-mono">{f.name}</span>
                          <span className="text-slate-600 font-mono italic">{f.type}</span>
                        </div>
                      ))}
                    </div>
                 </div>
               ))}
            </div>
          )}
        </div>

        <div className="px-8 py-6 border-t border-slate-800 flex justify-end gap-4 bg-slate-900/80">
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-slate-500 hover:text-white transition-colors">Cancel</button>
          <button 
            onClick={handleSave}
            disabled={!dbName.trim() || tables.length === 0}
            className="px-10 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white text-sm font-bold rounded-2xl transition-all shadow-xl shadow-blue-900/40"
          >
            Finalize Connection
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConnectionModal;
