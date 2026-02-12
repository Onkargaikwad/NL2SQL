
import React from 'react';
import { DatabaseSchema } from '../types';
import { SAMPLE_SCHEMAS } from '../constants';

interface SidebarProps {
  currentSchema: DatabaseSchema;
  userSchemas: DatabaseSchema[];
  onSchemaChange: (schema: DatabaseSchema) => void;
  onDeleteSchema: (id: string) => void;
  onNewConnection: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentSchema, userSchemas, onSchemaChange, onDeleteSchema, onNewConnection }) => {
  const allSchemas = [...SAMPLE_SCHEMAS, ...userSchemas];
  const userSchemaIds = new Set(userSchemas.map(s => s.id));

  return (
    <aside className="w-80 h-full border-r border-slate-800 bg-slate-900 flex flex-col overflow-hidden shrink-0">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-400 shadow-xl shadow-blue-900/20" />
          <span className="font-bold tracking-tight text-xl">Database Lab</span>
        </div>

        <nav className="space-y-6 overflow-y-auto no-scrollbar pb-10">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Connections</h3>
            <div className="space-y-1">
              {allSchemas.map(s => (
                <button
                  key={s.id}
                  onClick={() => onSchemaChange(s)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm flex items-center justify-between transition-colors group ${currentSchema.id === s.id
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-600/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                    }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <svg className={`w-4 h-4 shrink-0 ${currentSchema.id === s.id ? 'text-blue-400' : 'text-slate-600 group-hover:text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7c-2 0-3 1-3 3z" />
                    </svg>
                    <span className="truncate">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {userSchemaIds.has(s.id) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSchema(s.id);
                        }}
                        className="p-1.5 rounded-md text-slate-600 hover:text-red-400 hover:bg-red-400/10 transition-all opacity-0 group-hover:opacity-100"
                        title="Delete Connection"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                    {currentSchema.id === s.id && <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Actions</h3>
            <div className="space-y-2">
              <button
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white transition-all font-medium border border-blue-600/20"
                onClick={onNewConnection}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Connection
              </button>
            </div>
          </div>
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-slate-800 bg-slate-900/80">
        <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-slate-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">Administrator</p>
              <p className="text-xs text-slate-500 truncate">Generic DB Context</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
