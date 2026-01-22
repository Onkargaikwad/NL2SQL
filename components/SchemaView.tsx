
import React from 'react';
import { DatabaseSchema, TableOrCollection } from '../types';

interface SchemaViewProps {
  schema: DatabaseSchema;
  onUpdate: (schema: DatabaseSchema) => void;
}

const SchemaView: React.FC<SchemaViewProps> = ({ schema }) => {
  return (
    <div className="h-full overflow-y-auto p-8 bg-slate-950 no-scrollbar">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Schema Explorer</h2>
            <p className="text-slate-400">Visualization of tables, collections, and relationships.</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg">
              <span className="text-xs text-slate-500 block uppercase font-bold tracking-tighter">Dialect</span>
              <span className="text-sm font-mono text-blue-400">{schema.dialect}</span>
            </div>
            <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg">
              <span className="text-xs text-slate-500 block uppercase font-bold tracking-tighter">Entities</span>
              <span className="text-sm font-mono text-blue-400">{schema.items.length}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {schema.items.map((item, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg hover:border-slate-600 transition-colors group">
              <div className="px-4 py-3 bg-slate-800/50 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="font-mono text-sm font-bold text-slate-200">{item.name}</span>
                </div>
                <span className="text-[10px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                  {schema.dialect.includes('Mongo') ? 'Collection' : 'Table'}
                </span>
              </div>
              <div className="p-4 space-y-3">
                {item.fields.map((field, fIdx) => (
                  <div key={fIdx} className="flex items-start justify-between text-xs">
                    <div className="flex items-center gap-2">
                      {field.isPrimary ? (
                        <svg className="w-3 h-3 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" />
                        </svg>
                      ) : (
                        <div className="w-1 h-1 bg-slate-700 rounded-full ml-1" />
                      )}
                      <span className={`${field.isPrimary ? 'text-yellow-500 font-bold' : 'text-slate-300'} font-mono`}>{field.name}</span>
                    </div>
                    <span className="text-slate-500 font-mono text-[10px] uppercase">{field.type}</span>
                  </div>
                ))}
              </div>
              <div className="px-4 py-3 bg-slate-900/50 border-t border-slate-800/30">
                <button className="text-[10px] text-slate-500 hover:text-white transition-colors flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  Edit Entity
                </button>
              </div>
            </div>
          ))}

          {/* New Entity Placeholder */}
          <div className="border-2 border-dashed border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center gap-4 text-slate-500 hover:border-slate-600 hover:text-slate-400 transition-all cursor-pointer">
            <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span className="text-sm font-medium">Add Entity</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchemaView;
