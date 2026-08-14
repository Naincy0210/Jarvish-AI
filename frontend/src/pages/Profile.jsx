import React from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Shield, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12 flex flex-col justify-center">
        <div className="w-full bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col items-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white text-3xl font-bold shadow-xl shadow-cyan-500/20 mb-6">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <h1 className="text-2xl font-bold text-slate-100 mb-1">{user.name}</h1>
          <p className="text-sm font-mono text-cyan-400 mb-8">Jarvish AI Verified User</p>

          <div className="w-full space-y-4 mb-8">
            <div className="flex items-center space-x-4 p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <Mail className="w-5 h-5 text-cyan-400" />
              <div>
                <div className="text-xs font-mono text-slate-500 uppercase">Email Address</div>
                <div className="text-sm text-slate-200">{user.email}</div>
              </div>
            </div>

            <div className="flex items-center space-x-4 p-4 rounded-2xl bg-slate-950 border border-slate-800">
              <Shield className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-xs font-mono text-slate-500 uppercase">Account Security</div>
                <div className="text-sm text-slate-200">JWT Token Session Protected</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full py-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-semibold flex items-center justify-center space-x-2 transition-all"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out of Jarvish AI</span>
          </button>
        </div>
      </main>
    </div>
  );
}

