
import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  isProcessing: boolean;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ messages, onSendMessage, isProcessing }) => {
  const [input, setInput] = useState('');
  const [expandedQueryIds, setExpandedQueryIds] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isProcessing) {
      onSendMessage(input);
      setInput('');
    }
  };

  const toggleQuery = (id: string) => {
    setExpandedQueryIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/20">
      {/* Message List */}
      <div className="flex-1 overflow-y-auto px-8 py-10 space-y-12 no-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] flex gap-5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center text-xs font-bold shadow-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white shadow-indigo-900/40' : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}>
                {msg.role === 'user' ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                )}
              </div>

              <div className="space-y-4 flex flex-col">
                <div className={`px-6 py-5 rounded-3xl text-sm leading-relaxed shadow-lg transition-all border ${msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none border-indigo-500'
                    : 'bg-slate-900/80 text-slate-200 rounded-tl-none border-slate-800 backdrop-blur-sm'
                  }`}>
                  <p className="whitespace-pre-wrap leading-7">{msg.content}</p>
                </div>

                {msg.query && (
                  <div className="flex flex-col items-start gap-3 w-full">
                    <button
                      onClick={() => toggleQuery(msg.id)}
                      className="flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-[10px] font-black text-slate-500 hover:text-blue-400 hover:border-blue-500/30 transition-all uppercase tracking-[0.2em] shadow-lg group"
                    >
                      <svg className={`w-3.5 h-3.5 transition-transform duration-300 ${expandedQueryIds.has(msg.id) ? 'rotate-180 text-blue-400' : 'group-hover:text-blue-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                      </svg>
                      {expandedQueryIds.has(msg.id) ? 'Hide Generated Query' : 'View Generated Query'}
                    </button>

                    {expandedQueryIds.has(msg.id) && (
                      <div className="w-full max-w-4xl bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl animate-in slide-in-from-top-4 duration-500">
                        <div className="px-5 py-3 bg-slate-900/80 flex items-center justify-between border-b border-slate-800/50">
                          <span className="text-[10px] font-mono text-slate-500 font-black uppercase tracking-widest">Query Execution Console</span>
                          <button
                            onClick={() => navigator.clipboard.writeText(msg.query || '')}
                            className="text-[10px] uppercase font-black text-blue-500 hover:text-blue-400 transition-colors tracking-tighter"
                          >
                            Copy SQL
                          </button>
                        </div>
                        <pre className="p-6 text-xs font-mono text-emerald-400 overflow-x-auto whitespace-pre-wrap bg-slate-950/80 leading-relaxed border-l-4 border-l-emerald-500/30">
                          {msg.query}
                        </pre>

                        {msg.explanation && (
                          <div className="px-6 py-4 bg-slate-900/50 border-t border-slate-800/50">
                            <p className="text-[11px] text-slate-400 leading-relaxed italic">
                              {msg.explanation}
                            </p>
                          </div>
                        )}

                        {/* Simulated Execution Results */}
                        {msg.results && (
                          <div className="border-t border-slate-800/50">
                            <div className="px-5 py-2 bg-slate-900/30">
                              <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Results (Fetched from Host)</span>
                            </div>
                            <div className="p-4 overflow-x-auto">
                              <table className="w-full text-left text-[11px] font-mono border-collapse">
                                <thead>
                                  <tr className="border-b border-slate-800">
                                    {Object.keys(msg.results[0]).map(k => (
                                      <th key={k} className="py-2 px-3 text-slate-500 uppercase">{k}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {msg.results.map((row, idx) => (
                                    <tr key={idx} className="border-b border-slate-900 hover:bg-white/5 transition-colors">
                                      {Object.values(row).map((v, i) => (
                                        <td key={i} className="py-2 px-3 text-slate-300">{String(v)}</td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {msg.explanation && !expandedQueryIds.has(msg.id) && (
                  <span className="text-[10px] text-slate-600 font-black uppercase tracking-[0.25em] ml-1 opacity-70">
                    {msg.explanation}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        {isProcessing && (
          <div className="flex justify-start">
            <div className="flex gap-5">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 flex items-center justify-center border border-slate-800 animate-pulse">
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.8)]"></div>
              </div>
              <div className="bg-slate-900/40 text-slate-500 px-6 py-4 rounded-3xl text-xs italic border border-slate-800/50 shadow-inner">
                Processing natural language & executing on database...
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-10 bg-slate-900/90 border-t border-slate-800/50 backdrop-blur-2xl">
        <form onSubmit={handleSubmit} className="relative max-w-5xl mx-auto group">
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 rounded-[2rem] blur opacity-0 group-focus-within:opacity-100 transition duration-1000"></div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isProcessing}
            placeholder="Ask your database anything... (e.g. 'Show me top customers by value')"
            className="relative w-full bg-slate-950/80 border border-slate-800/80 rounded-[1.5rem] px-10 py-6 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/30 transition-all text-slate-100 placeholder-slate-600 disabled:opacity-50 shadow-2xl"
          />
          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className="absolute right-4 top-4 bottom-4 px-10 bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:from-blue-500 hover:to-indigo-600 transition-all disabled:opacity-30 disabled:grayscale shadow-xl shadow-blue-900/40"
          >
            {isProcessing ? 'Thinking' : 'Run Query'}
          </button>
        </form>
        <div className="flex justify-center items-center gap-10 mt-6 opacity-30">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Bridge: Connected</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></div>
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Context: Global</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
