import React, { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import AiAvatar from '../components/AiAvatar';
import { sendChatMessage } from '../services/api';
import { Mic, MicOff, Square } from 'lucide-react';

export default function Voice() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [avatarState, setAvatarState] = useState('idle');
  const [statusText, setStatusText] = useState('Click microphone to speak with Jarvish');
  const recRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => { setListening(true); setAvatarState('listening'); setStatusText('Listening...'); };
      recognition.onresult = (e) => { setTranscript(e.results[e.resultIndex][0].transcript); };
      recognition.onerror = () => { setListening(false); setAvatarState('idle'); setStatusText('Microphone error.'); };
      recognition.onend = () => {
        setListening(false);
        if (transcript.trim()) handleVoiceQuery(transcript);
        else { setAvatarState('idle'); setStatusText('Ready'); }
      };
      recRef.current = recognition;
    }
  }, [transcript]);

  const toggleListening = () => {
    if (!recRef.current) { alert('Speech Recognition not supported in this browser.'); return; }
    if (listening) recRef.current.stop();
    else { setTranscript(''); recRef.current.start(); }
  };

  const handleVoiceQuery = async (txt) => {
    setAvatarState('thinking');
    setStatusText('Processing...');
    try {
      const res = await sendChatMessage(txt);
      setResponse(res.response);
      setAvatarState('speaking');
      setStatusText('Speaking...');
      speakText(res.response);
    } catch {
      setAvatarState('idle'); setStatusText('Error processing query.');
    }
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.onend = () => { setSpeaking(false); setAvatarState('idle'); setStatusText('Ready'); };
      setSpeaking(true);
      window.speechSynthesis.speak(utt);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 flex flex-col items-center justify-center">
        <div className="w-full bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col items-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <h1 className="text-2xl font-bold tracking-wider mb-2 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">JARVISH VOICE ASSISTANT</h1>
          <p className="text-xs font-mono text-slate-400 mb-6 uppercase tracking-widest">{statusText}</p>
          <AiAvatar state={avatarState} message={response || transcript || 'Speak into the microphone...'} />
          <div className="mt-8 flex items-center space-x-4">
            <button onClick={toggleListening} className={`w-16 h-16 rounded-full flex items-center justify-center shadow-xl transition-all ${listening ? 'bg-red-500 text-white animate-pulse shadow-red-500/40' : 'bg-gradient-to-tr from-emerald-600 to-cyan-600 text-white hover:scale-105'}`}>
              {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
            {speaking && (
              <button onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); setAvatarState('idle'); }} className="w-16 h-16 rounded-full bg-amber-500 text-white flex items-center justify-center animate-bounce">
                <Square className="w-6 h-6" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full mt-10">
            <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl">
              <div className="text-xs font-mono text-slate-400 mb-2 uppercase">Live Transcript</div>
              <div className="text-sm text-slate-200 min-h-[60px] italic">{transcript || 'No speech captured yet...'}</div>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl">
              <div className="text-xs font-mono text-cyan-400 mb-2 uppercase">Jarvish Spoken Response</div>
              <div className="text-sm text-slate-200 min-h-[60px]">{response || 'Awaiting voice command...'}</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

