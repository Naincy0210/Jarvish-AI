import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { voiceChat } from "../services/api";
import LoadingSpinner from "../components/common/LoadingSpinner";
import JarvishAvatar from "../components/chat/JarvishAvatar";
import { useEmotionAvatar } from "../context/EmotionContext";
import { useAudioLipSync } from "../hooks/useAudioLipSync";

const VOICE_SESSION_KEY = "jarvish-voice-session";

function getErrorMessage(error) {
  // Gemini free-tier quota exhausted → the AI service is temporarily at capacity.
  if (error?.response?.status === 503) {
    const detail = error?.response?.data?.detail;
    if (typeof detail === "string" && /quota|capacity|temporarily/i.test(detail)) {
      return (
        "The AI service is temporarily at capacity (Gemini free-tier request quota " +
        "exhausted). Please try again later or configure a Gemini API key with " +
        "available quota in .env."
      );
    }
  }
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return error?.message || "Unable to process voice request.";
}

export default function VoicePage() {
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const assistantAudioRef = useRef(null);
  const [sessionId, setSessionId] = useState(
    () => localStorage.getItem(VOICE_SESSION_KEY) || null
  );
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [assistantAudioUrl, setAssistantAudioUrl] = useState(null);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { expression } = useEmotionAvatar();
  const isAssistantSpeaking = useAudioLipSync(assistantAudioRef, assistantAudioUrl);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (assistantAudioUrl) URL.revokeObjectURL(assistantAudioUrl);
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    };
  }, [audioUrl, assistantAudioUrl]);

  async function startRecording() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Microphone recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      const options = { mimeType: "audio/webm" };
      const recorder = new MediaRecorder(stream, options);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setTranscript("");
      setReply("");
      setAssistantAudioUrl(null);
    } catch (err) {
      setError("Unable to access the microphone. Please check your permissions.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  async function submitAudio(blob) {
    if (!blob) return;
    setBusy(true);
    setError(null);

    try {
      const data = await voiceChat(blob, { sessionId, speakReply: true });
      setTranscript(data.transcript || "");
      setReply(data.reply || "");
      if (data.session_id) {
        setSessionId(data.session_id);
        localStorage.setItem(VOICE_SESSION_KEY, data.session_id);
      }

      if (data.audio_base64) {
        const binary = atob(data.audio_base64);
        const buffer = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          buffer[i] = binary.charCodeAt(i);
        }
        const audioBlob = new Blob([buffer], {
          type: data.content_type || "audio/mpeg",
        });
        setAssistantAudioUrl(URL.createObjectURL(audioBlob));
      } else {
        setAssistantAudioUrl(null);
      }
    } catch (err) {
      setError(getErrorMessage(err));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function handleUploadChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    submitAudio(file);
    event.target.value = "";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Voice Assistant</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Speak your question and let Jarvish answer with transcribed text and audio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/chat" className="btn-secondary !py-2 text-xs">
            Switch to chat
          </Link>
        </div>
      </div>

      <section className="card space-y-4">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-brand-50/70 via-sky-50/70 to-white p-4 dark:border-slate-800 dark:from-slate-900/80 dark:via-brand-950/40 dark:to-slate-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <JarvishAvatar
              mode={isAssistantSpeaking ? "speaking" : "idle"}
              expression={expression}
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {isAssistantSpeaking ? "Jarvish is speaking the answer." : "Jarvish is ready for your voice request."}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                The avatar mouth will animate whenever the assistant audio is playing and stop immediately when it ends.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">Record a question</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tap record, ask your question, then send it to Jarvish.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              className="btn-primary !py-2 text-xs"
              disabled={busy}
            >
              {recording ? "Stop recording" : "Start recording"}
            </button>
            <label className="btn-secondary !py-2 text-xs cursor-pointer">
              Upload audio
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={handleUploadChange}
                disabled={busy}
              />
            </label>
          </div>
        </div>

        {recording && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200">
            Recording in progress… speak now.
          </div>
        )}

        {audioUrl && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Playback your recorded question
            </p>
            <audio controls src={audioUrl} className="w-full" />
            <button
              type="button"
              className="btn-primary !py-2 text-xs"
              onClick={() => submitAudio(audioBlob)}
              disabled={busy}
            >
              {busy ? "Sending…" : "Send voice query"}
            </button>
          </div>
        )}

        {!audioUrl && (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
            Use your microphone or upload an audio file to ask a question aloud.
          </p>
        )}

        {error && (
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        )}
      </section>

      {(transcript || reply || assistantAudioUrl) && (
        <section className="card space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold">Jarvish response</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Review the transcribed question and the AI response.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Session {sessionId ? "saved" : "new"}
            </span>
          </div>

          {transcript && (
            <div>
              <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Transcript</h4>
              <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                {transcript}
              </p>
            </div>
          )}

          {reply && (
            <div>
              <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Assistant reply</h4>
              <p className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                {reply}
              </p>
            </div>
          )}

          {assistantAudioUrl && (
            <div>
              <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Audio reply
              </h4>
              <audio ref={assistantAudioRef} controls src={assistantAudioUrl} className="mt-2 w-full" />
            </div>
          )}
        </section>
      )}

      {busy && (
        <div className="card">
          <LoadingSpinner label="Processing voice request…" />
        </div>
      )}
    </div>
  );
}
