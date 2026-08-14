import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { detectEmotion } from "../services/api";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useEmotionAvatar } from "../context/EmotionContext";

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return error?.message || "Emotion analysis failed.";
}

async function captureVideoFrame(videoEl) {
  if (!videoEl || videoEl.readyState < 2) {
    throw new Error("The camera is not ready yet.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = videoEl.videoWidth || 640;
  canvas.height = videoEl.videoHeight || 480;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Could not capture frame."));
        else resolve(blob);
      },
      "image/jpeg",
      0.9
    );
  });
}

export default function EmotionPage() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const { applyEmotionResult } = useEmotionAvatar();

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  async function startCamera() {
    setCameraError(null);
    setError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
    } catch (err) {
      const message =
        err?.name === "NotAllowedError"
          ? "Camera permission was denied."
          : err?.message || "Could not access the camera.";
      setCameraError(message);
      toast.error(message);
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  }

  async function runDetection(file) {
    setBusy(true);
    setError(null);

    try {
      const payload = file || (cameraOn ? await captureVideoFrame(videoRef.current) : null);
      if (!payload) {
        toast.error("Start the camera or choose an image first.");
        return;
      }

      const data = await detectEmotion(payload, { source: "webcam" });
      setResult(data);
      applyEmotionResult(data);
      toast.success(`Detected ${data.emotion || "an emotion"}`);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setPreviewUrl(nextUrl);
    runDetection(file);
    event.target.value = "";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Emotion Detector</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Capture a face image and let Jarvish analyze the current emotion.
          </p>
        </div>
        <Link to="/dashboard" className="btn-secondary !py-2 text-xs">
          Back to dashboard
        </Link>
      </div>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold">Try a live sample</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Use your camera or upload a picture to test the model.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!cameraOn ? (
              <button type="button" className="btn-secondary !py-2 text-xs" onClick={startCamera} disabled={busy}>
                Start camera
              </button>
            ) : (
              <button type="button" className="btn-secondary !py-2 text-xs" onClick={stopCamera} disabled={busy}>
                Stop camera
              </button>
            )}
            <label className="btn-primary !py-2 text-xs cursor-pointer">
              Upload image
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} disabled={busy} />
            </label>
            <button type="button" className="btn-primary !py-2 text-xs" onClick={() => runDetection()} disabled={busy || !cameraOn}>
              {busy ? "Analyzing…" : "Analyze frame"}
            </button>
          </div>
        </div>

        {cameraError && <p className="text-sm text-rose-600 dark:text-rose-400">{cameraError}</p>}

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
          {cameraOn ? (
            <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
          ) : previewUrl ? (
            <img src={previewUrl} alt="Selected preview" className="aspect-video w-full object-cover" />
          ) : (
            <div className="flex aspect-video items-center justify-center text-sm text-slate-400">
              Camera preview or uploaded image will appear here.
            </div>
          )}
        </div>
      </section>

      {busy && (
        <div className="card">
          <LoadingSpinner label="Analyzing emotion…" />
        </div>
      )}

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {result && (
        <section className="card space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold">Result</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                The latest analysis from the emotion service.
              </p>
            </div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              {result.emotion}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs uppercase tracking-wide text-slate-400">Confidence</p>
              <p className="mt-1 font-semibold text-slate-700 dark:text-slate-100">
                {(result.confidence * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs uppercase tracking-wide text-slate-400">Face detected</p>
              <p className="mt-1 font-semibold text-slate-700 dark:text-slate-100">
                {result.face_detected ? "Yes" : "No"}
              </p>
            </div>
          </div>

          {result.raw_scores && Object.keys(result.raw_scores).length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-950">
              <p className="text-xs uppercase tracking-wide text-slate-400">Detailed scores</p>
              <ul className="mt-2 space-y-1">
                {Object.entries(result.raw_scores).map(([label, score]) => (
                  <li key={label} className="flex items-center justify-between gap-3">
                    <span className="capitalize text-slate-600 dark:text-slate-300">{label}</span>
                    <span className="font-medium text-slate-700 dark:text-slate-100">{(score * 100).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
