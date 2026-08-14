import React, { useState, useRef, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { detectVision } from '../services/api';
import { Camera, CameraOff, Sparkles, AlertCircle } from 'lucide-react';

export default function Vision() {
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const intervalRef = useRef(null);

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setActive(true);
      // Start periodic frame analysis
      intervalRef.current = setInterval(captureAndDetect, 3000);
    } catch (err) {
      console.error(err);
      setError('Camera permission denied or camera unavailable.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    if (intervalRef.current) clearInterval(intervalRef.current);
    setActive(false);
    setResult(null);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const captureAndDetect = async () => {
    if (!videoRef.current || !canvasRef.current || !active) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

    setLoading(true);
    try {
      const res = await detectVision(dataUrl);
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 flex flex-col items-center justify-center">
        <div className="w-full bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl flex flex-col items-center relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-32 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

          <h1 className="text-2xl font-bold tracking-wider mb-2 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            JARVISH VISION & EMOTION
          </h1>
          <p className="text-xs font-mono text-slate-400 mb-6 uppercase tracking-widest">Real-time Facial Recognition & Analysis</p>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center space-x-3 w-full max-w-lg">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="relative w-full max-w-xl aspect-video bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl flex items-center justify-center">
            <video ref={videoRef} playsInline muted className={`w-full h-full object-cover ${active ? 'block' : 'hidden'}`} />
            {!active && (
              <div className="flex flex-col items-center text-slate-500 p-6 text-center">
                <Camera className="w-16 h-16 text-purple-500/30 mb-4 animate-pulse" />
                <p className="text-sm">Camera stream is offline. Click below to initialize vision.</p>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="mt-6 flex items-center space-x-4">
            {!active ? (
              <button
                onClick={startCamera}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-purple-500/20 flex items-center space-x-2 transition-all"
              >
                <Camera className="w-5 h-5" />
                <span>Open Camera</span>
              </button>
            ) : (
              <button
                onClick={stopCamera}
                className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold shadow-lg shadow-red-500/20 flex items-center space-x-2 transition-all"
              >
                <CameraOff className="w-5 h-5" />
                <span>Close Camera</span>
              </button>
            )}
          </div>

          {/* Vision Results Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-xl mt-8">
            <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
              <div className="text-xs font-mono text-slate-400 mb-1 uppercase">Face Detected</div>
              <div className="text-xl font-bold text-slate-100">
                {result ? (result.face_detected ? 'Yes (1+ Face)' : 'No Face') : 'Awaiting stream...'}
              </div>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
              <div className="text-xs font-mono text-purple-400 mb-1 uppercase">Facial Emotion / State</div>
              <div className="text-xl font-bold text-slate-100">
                {result ? result.emotion : 'Emotion detection unavailable'}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

