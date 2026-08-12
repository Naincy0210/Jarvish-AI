import { useCallback, useEffect, useRef, useState } from "react";
import { Paperclip, Mic, Square, Send, X, FileText, Loader as Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { uploadKnowledgePdf, speechToText } from "../../services/api";

export default function MessageComposer({ onSend, disabled = false, onVoiceStart, onVoiceEnd, onActivity }) {
  const [input, setInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const dragCounterRef = useRef(0);

  const handleFiles = useCallback(async (fileList) => {
    const files = Array.from(fileList);
    const valid = files.filter((f) => {
      const ext = f.name.toLowerCase().split(".").pop();
      return ["pdf", "txt"].includes(ext) || f.type === "application/pdf";
    });
    if (valid.length === 0) { toast.error("Only PDF and TXT files are supported."); return; }

    for (const file of valid) {
      const fid = `${file.name}-${Date.now()}`;
      setUploadingFiles((p) => [...p, { id: fid, name: file.name, status: "uploading" }]);
      try {
        if (file.name.toLowerCase().endsWith(".pdf")) {
          const result = await uploadKnowledgePdf(file);
          setAttachments((p) => [...p, { id: fid, name: file.name, documentId: result.document_id, chunks: result.chunks, status: "done" }]);
          toast.success(`${file.name} ready for reference`);
        } else {
          const text = await file.text();
          setAttachments((p) => [...p, { id: fid, name: file.name, content: text.slice(0, 5000), status: "done" }]);
          toast.success(`${file.name} attached`);
        }
        onActivity?.({ type: "reading", label: `Reading ${file.name}` });
      } catch (err) {
        const detail = err?.response?.data?.detail;
        const msg = typeof detail === "string" ? detail : "Upload failed";
        setUploadingFiles((p) => p.map((f) => f.id === fid ? { ...f, status: "error", error: msg } : f));
        toast.error(`${file.name}: ${msg}`);
      } finally {
        setUploadingFiles((p) => p.filter((f) => f.id !== fid));
      }
    }
  }, [onActivity]);

  function handleFileSelect(e) {
    if (e.target.files?.length > 0) handleFiles(e.target.files);
    e.target.value = "";
  }

  function removeAttachment(id) { setAttachments((p) => p.filter((a) => a.id !== id)); }

  useEffect(() => {
    function onDragEnter(e) { e.preventDefault(); dragCounterRef.current++; if (e.dataTransfer?.types?.includes("Files")) setIsDragging(true); }
    function onDragLeave(e) { e.preventDefault(); dragCounterRef.current--; if (dragCounterRef.current === 0) setIsDragging(false); }
    function onDragOver(e) { e.preventDefault(); }
    function onDrop(e) { e.preventDefault(); dragCounterRef.current = 0; setIsDragging(false); if (e.dataTransfer?.files?.length > 0) handleFiles(e.dataTransfer.files); }
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => { window.removeEventListener("dragenter", onDragEnter); window.removeEventListener("dragleave", onDragLeave); window.removeEventListener("dragover", onDragOver); window.removeEventListener("drop", onDrop); };
  }, [handleFiles]);

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia) { toast.error("Voice recording is not supported."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      rec.onstop = handleRecordingStop;
      rec.start();
      mediaRecorderRef.current = rec;
      setIsRecording(true);
      onVoiceStart?.();
    } catch (err) {
      toast.error(err?.name === "NotAllowedError" ? "Microphone permission denied." : "Could not access microphone.");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current?.state !== "inactive") mediaRecorderRef.current?.stop();
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setIsRecording(false);
    onVoiceEnd?.();
  }

  async function handleRecordingStop() {
    const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
    if (blob.size === 0) return;
    setIsTranscribing(true);
    onActivity?.({ type: "thinking", label: "Transcribing audio" });
    try {
      const result = await speechToText(blob, "recording.webm");
      const transcript = (result.text || "").trim();
      if (transcript) { setInput((p) => p ? `${p} ${transcript}` : transcript); inputRef.current?.focus(); }
      else toast.error("No speech detected. Please try again.");
    } catch (err) {
      toast.error(typeof err?.response?.data?.detail === "string" ? err.response.data.detail : "Transcription failed.");
    } finally { setIsTranscribing(false); }
  }

  function handleSend() {
    const text = input.trim();
    if (!text || disabled) return;
    onSend(text, attachments);
    setInput("");
    setAttachments([]);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  useEffect(() => () => { if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop()); }, []);

  const hasContent = input.trim().length > 0;

  return (
    <>
      {isDragging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-jarvis-bg/80 backdrop-blur-sm">
          <div className="glass rounded-3xl border-2 border-dashed border-jarvis-cyan/40 p-12 text-center">
            <FileText size={48} className="mx-auto mb-4 text-jarvis-cyan" />
            <p className="font-display text-lg font-semibold text-jarvis-cyan">Drop files to attach</p>
            <p className="mt-1 text-sm text-jarvis-text-dim">PDF and TXT supported</p>
          </div>
        </div>
      )}

      {(attachments.length > 0 || uploadingFiles.length > 0) && (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachments.map((att) => (
            <div key={att.id} className="flex items-center gap-2 rounded-lg border border-jarvis-border bg-jarvis-panel/60 px-2.5 py-1.5 text-xs animate-slide-in">
              <FileText size={12} className="text-jarvis-cyan" />
              <span className="max-w-[140px] truncate text-jarvis-text">{att.name}</span>
              {att.chunks && <span className="text-jarvis-muted">{att.chunks} chunks</span>}
              <button type="button" onClick={() => removeAttachment(att.id)} className="text-jarvis-muted hover:text-jarvis-red"><X size={12} /></button>
            </div>
          ))}
          {uploadingFiles.map((f) => (
            <div key={f.id} className="flex items-center gap-2 rounded-lg border border-jarvis-border bg-jarvis-panel/60 px-2.5 py-1.5 text-xs">
              <Loader2 size={12} className="animate-spin text-jarvis-cyan" />
              <span className="max-w-[140px] truncate text-jarvis-text-dim">{f.name}</span>
              <span className="text-jarvis-muted">uploading…</span>
            </div>
          ))}
        </div>
      )}

      <div className="glass rounded-2xl border border-jarvis-border p-2 transition focus-within:border-jarvis-cyan/30 focus-within:shadow-glow-sm">
        <div className="flex items-end gap-2">
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={disabled || isRecording}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-jarvis-text-dim transition hover:bg-jarvis-panel/60 hover:text-jarvis-cyan disabled:opacity-40"
            title="Attach file">
            <Paperclip size={18} />
          </button>
          <input ref={fileInputRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" multiple className="hidden" onChange={handleFileSelect} />

          <textarea ref={inputRef}
            className="flex-1 resize-none bg-transparent px-1 py-2 text-sm text-jarvis-text outline-none placeholder:text-jarvis-muted"
            placeholder={isRecording ? "Listening…" : "Message J.A.R.V.I.S… (Enter to send, Shift+Enter for newline)"}
            value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown}
            disabled={disabled || isRecording || isTranscribing} maxLength={8000} rows={1}
            style={{ minHeight: "36px", maxHeight: "120px" }} />

          {isRecording ? (
            <button type="button" onClick={stopRecording}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-jarvis-red/20 text-jarvis-red transition hover:bg-jarvis-red/30"
              title="Stop recording">
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button type="button" onClick={startRecording} disabled={disabled || isTranscribing}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-jarvis-text-dim transition hover:bg-jarvis-panel/60 hover:text-jarvis-green disabled:opacity-40"
              title="Voice input">
              <Mic size={18} />
            </button>
          )}

          <button type="button" onClick={handleSend} disabled={disabled || !hasContent || isRecording || isTranscribing}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-jarvis-cyan/90 text-jarvis-bg shadow-glow-sm transition hover:bg-jarvis-cyan hover:shadow-glow disabled:opacity-30 disabled:shadow-none"
            title="Send message">
            <Send size={16} />
          </button>
        </div>

        {isRecording && (
          <div className="mt-2 flex items-center justify-center gap-3 py-1.5">
            <div className="flex items-center gap-1">
              {[0,1,2,3,4,5,6].map((i) => (
                <span key={i} className="w-0.5 rounded-full bg-jarvis-green"
                  style={{ height: `${6 + Math.abs(Math.sin(Date.now()/200 + i*0.6)) * 12}px`, animation: "wave 0.6s ease-in-out infinite", animationDelay: `${i*0.08}s` }} />
              ))}
            </div>
            <span className="hud-cyan text-jarvis-green">Listening…</span>
            <button type="button" onClick={stopRecording} className="text-xs text-jarvis-muted hover:text-jarvis-red">Cancel</button>
          </div>
        )}

        {isTranscribing && (
          <div className="mt-2 flex items-center justify-center gap-2 py-1.5">
            <Loader2 size={12} className="animate-spin text-jarvis-cyan" />
            <span className="hud-cyan">Transcribing…</span>
          </div>
        )}
      </div>
    </>
  );
}
