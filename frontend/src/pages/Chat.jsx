import React, { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import { sendChatMessage, fetchConversations, fetchMessages } from '../services/api';
import { Send, Plus, MessageSquare, Bot, User, Sparkles } from 'lucide-react';

export default function Chat() {
  const [convs, setConvs] = useState([]);
  const [convId, setConvId] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { fetchConversations().then(d => { setConvs(d); if(d.length) setConvId(d[0].id); }); }, []);
  useEffect(() => { if(convId) fetchMessages(convId).then(setMsgs); else setMsgs([]); }, [convId]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const txt = input;
    setInput('');
    setMsgs(p => [...p, { id: Date.now(), role: 'user', content: txt, created_at: new Date().toISOString() }]);
    setLoading(true);
    try {
      const res = await sendChatMessage(txt, convId);
      if(!convId) { setConvId(res.conversation_id); fetchConversations().then(setConvs); }
      setMsgs(p => [...p, { id: Date.now()+1, role: 'assistant', content: res.response, created_at: res.timestamp }]);
    } catch {
      setMsgs(p => [...p, { id: Date.now()+1, role: 'assistant', content: 'Error getting response.', created_at: new Date().toISOString() }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />
      <div className="flex-1 max-w-7xl mx-auto w-full flex flex-col md:flex-row overflow-hidden">
        <aside className="w-full md:w-80 bg-slate-900/50 border-r border-slate-800 p-4 flex flex-col">
          <button onClick={() => { setConvId(null); setMsgs([]); }} className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-medium flex items-center justify-center space-x-2 mb-4">
            <Plus className="w-5 h-5" /><span>New Conversation</span>
          </button>
          <div className="flex-1 overflow-y-auto space-y-2">
            {convs.map(c => (
              <button key={c.id} onClick={() => setConvId(c.id)} className={`w-full text-left p-3 rounded-xl flex items-center space-x-3 ${convId === c.id ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-300 hover:bg-slate-800'}`}>
                <MessageSquare className="w-4 h-4 flex-shrink-0" /><span className="text-sm truncate">{c.title}</span>
              </button>
            ))}
          </div>
        </aside>
        <main className="flex-1 flex flex-col bg-slate-950">
          <div className="p-4 border-b border-slate-800 bg-slate-900/30 flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-cyan-400" /><span className="font-semibold text-slate-200">Jarvish Neural Chat</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
            {msgs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-20">
                <Bot className="w-16 h-16 text-cyan-500/30 mb-4 animate-pulse" />
                <h3 className="text-lg font-medium text-slate-300">Start a conversation with Jarvish AI</h3>
              </div>
            ) : (
              msgs.map(m => {
                const isUser = m.role === 'user';
                return (
                  <div key={m.id} className={`flex items-start space-x-3 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isUser ? 'bg-blue-600 text-white' : 'bg-gradient-to-tr from-cyan-600 to-blue-500 text-white shadow-lg'}`}>
                      {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                    </div>
                    <div className={`max-w-xl rounded-2xl p-4 text-sm ${isUser ? 'bg-blue-600/25 border border-blue-500/30 text-slate-100' : 'bg-slate-900 border border-slate-800 text-slate-100'}`}>
                      <div className="whitespace-pre-wrap">{m.content}</div>
                      <div className={`text-[10px] mt-2 font-mono ${isUser ? 'text-blue-300 text-right' : 'text-slate-500'}`}>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                  </div>
                );
              })
            )}
            {loading && (
              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 text-white flex items-center justify-center"><Bot className="w-5 h-5 animate-spin" /></div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-sm text-slate-400">Jarvish is thinking...</div>
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form onSubmit={handleSend} className="p-4 border-t border-slate-800 bg-slate-900/30 flex items-center space-x-3">
            <input type="text" value={input} onChange={e => setInput(e.target.value)} placeholder="Type your message..." className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 text-sm" />
            <button type="submit" disabled={loading} className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-semibold"><Send className="w-5 h-5" /></button>
          </form>
        </main>
      </div>
    </div>
  );
}

