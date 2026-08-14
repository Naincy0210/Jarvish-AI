import React from 'react';
import { Cpu, Mic, Volume2, Sparkles } from 'lucide-react';

export default function AiAvatar({ state = 'idle', message = 'How can I help?' }) {
  // states: idle, listening, thinking, speaking
  const getStateDetails = () => {
    switch (state) {
      case 'listening':
        return {
          color: 'from-emerald-500 via-teal-500 to-cyan-500',
          animation: 'animate-avatar-active',
          label: 'Listening...',
          icon: Mic
        };
      case 'thinking':
        return {
          color: 'from-amber-500 via-orange-500 to-yellow-500',
          animation: 'animate-pulse',
          label: 'Processing Neural State...',
          icon: Sparkles
        };
      case 'speaking':
        return {
          color: 'from-purple-500 via-indigo-500 to-blue-500',
          animation: 'animate-avatar-active',
          label: 'Speaking...',
          icon: Volume2
        };
      default:
        return {
          color: 'from-cyan-500 via-blue-500 to-indigo-600',
          animation: 'animate-avatar-idle',
          label: 'Jarvish AI Ready',
          icon: Cpu
        };
    }
  };

  const details = getStateDetails();
  const Icon = details.icon;

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className="relative flex items-center justify-center">
        {/* Outer glowing rings */}
        <div className={`absolute w-56 h-56 rounded-full bg-gradient-to-tr ${details.color} opacity-20 blur-2xl ${details.animation}`} />
        <div className={`absolute w-44 h-44 rounded-full bg-gradient-to-tr ${details.color} opacity-30 blur-xl ${details.animation}`} />

        {/* Core Orb */}
        <div className={`relative w-36 h-36 rounded-full bg-gradient-to-tr ${details.color} p-[2px] shadow-2xl ${details.animation}`}>
          <div className="w-full h-full rounded-full bg-slate-950 flex flex-col items-center justify-center p-4 text-center overflow-hidden relative">
            {/* Inner tech scanlines */}
            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,rgba(6,182,212,0.1)_50%)] bg-[length:100%_4px]" />
            
            <Icon className="w-10 h-10 text-cyan-400 mb-2 relative z-10 animate-bounce" />
            <div className="text-xs font-mono uppercase tracking-widest text-cyan-300 relative z-10">
              {state}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 text-center max-w-md">
        <div className="text-xs font-mono text-cyan-400/80 mb-1 uppercase tracking-wider">{details.label}</div>
        <div className="text-lg md:text-xl font-medium text-slate-100 bg-slate-900/60 border border-cyan-500/20 px-6 py-3 rounded-2xl shadow-lg backdrop-blur-md">
          "{message}"
        </div>
      </div>
    </div>
  );
}

