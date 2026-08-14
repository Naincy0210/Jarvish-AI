import React, { useState } from 'react';
import Navbar from '../components/Navbar';
import AiAvatar from '../components/AiAvatar';
import { sendChatMessage } from '../services/api';
import { Send, Mic, Camera, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [input, setInput] = useState('');
  const [avatarState, setAvatarState] = useState('idle');
  const [avatarMessage, setAvatarMessage] = useState('How can I help you today?');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleQuickSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const query = input;
    setInput('');
    setLoading(true);
    setAvatarState('thinking');
    setAvatarMessage('Processing your request...');

    try {
      const res = await sendChatMessage(query);
      setAvatarState('speaking');
      setAvatarMessage(res.response);
    } catch (err) {
      setAvatarState('idle');
      setAvatarMessage('Sorry, I encountered an error processing that.');
    } finally {
      setLoading(false);
      setTimeout(() => setAvatarState('idle'), 4000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 flex flex-col items-center justify-center">
        <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col items-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <h1 className="text-2xl font-bold tracking-wider mb-2 bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
            JARVISH AI ASSISTANT
          </h1>
          <p className="text-xs font-mono text-slate-400 mb-6 uppercase tracking-widest">Multimodal Personal Neural Interface</p>
          <AiAvatar state={avatarState} message={avatarMessage} />
          <form onSubmit={handleQuickSend} className="w-full max-w-2xl mt-8 flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Jarvish anything or issue a command..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 shadow-inner text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-4 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-cyan-500/20 flex items-center justify-center transition-all disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-3xl mt-10">
            <button onClick={() => navigate('/chat')} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-cyan-500/50 flex flex-col items-center text-center transition-all group">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 mb-2 group-hover:scale-110 transition-transform"><Send className="w-5 h-5" /></div>
              <span className="text-sm font-medium text-slate-200">Chat System</span>
              <span className="text-xs text-slate-500 mt-0.5">LangGraph & History</span>
            </button>
            <button onClick={() => navigate('/voice')} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/50 flex flex-col items-center text-center transition-all group">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-2 group-hover:scale-110 transition-transform"><Mic className="w-5 h-5" /></div>
              <span className="text-sm font-medium text-slate-200">Voice Assistant</span>
              <span className="text-xs text-slate-500 mt-0.5">Microphone & TTS</span>
            </button>
            <button onClick={() => navigate('/vision')} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-purple-500/50 flex flex-col items-center text-center transition-all group">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-2 group-hover:scale-110 transition-transform"><Camera className="w-5 h-5" /></div>
              <span className="text-sm font-medium text-slate-200">Vision Camera</span>
              <span className="text-xs text-slate-500 mt-0.5">Face & Emotion</span>
            </button>
            <button onClick={() => navigate('/knowledge')} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-blue-500/50 flex flex-col items-center text-center transition-all group">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-2 group-hover:scale-110 transition-transform"><BookOpen className="w-5 h-5" /></div>
              <span className="text-sm font-medium text-slate-200">RAG Knowledge</span>
              <span className="text-xs text-slate-500 mt-0.5">ChromaDB Vectors</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

