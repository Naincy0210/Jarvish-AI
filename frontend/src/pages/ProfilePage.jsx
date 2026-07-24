import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import {
  attendanceCheckIn,
  attendanceCheckOut,
  fetchAttendanceSummary,
  recognizeFace,
} from "../services/api";
import LoadingSpinner from "../components/common/LoadingSpinner";

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(value);
  }
}

function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  return error?.message || "Face request failed.";
}

async function captureVideoFrame(videoEl) {
  if (!videoEl || videoEl.readyState < 2) {
    throw new Error("Camera is not ready yet.");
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

/**
 * User profile — GET /profile + face enroll/recognize via POST /face-recognition.
 */
export default function ProfilePage() {
  const { user, loading, refreshProfile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [attendanceBusy, setAttendanceBusy] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user && !loading) {
      setError("Could not load profile.");
    } else {
      setError(null);
    }
  }, [user, loading]);

  useEffect(() => {
    let cancelled = false;
    async function loadAttendance() {
      try {
        const summary = await fetchAttendanceSummary();
        if (!cancelled) setAttendanceSummary(summary);
      } catch {
        // Non-fatal on profile
      }
    }
    if (user) loadAttendance();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function handleRefresh() {
    setRefreshing(true);
    setError(null);
    try {
      await refreshProfile();
      toast.success("Profile refreshed");
    } catch {
      setError("Could not refresh profile.");
      toast.error("Could not refresh profile.");
    } finally {
      setRefreshing(false);
    }
  }

  async function startCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera is not supported in this browser.");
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
          ? "Camera permission denied."
          : err?.message || "Could not access camera.";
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

  async function runFaceAction(enroll) {
    setBusy(true);
    try {
      let file;
      if (cameraOn) {
        file = await captureVideoFrame(videoRef.current);
      } else if (fileInputRef.current?.files?.[0]) {
        file = fileInputRef.current.files[0];
      } else {
        toast.error("Start the camera or choose an image first.");
        return;
      }

      const result = await recognizeFace(file, {
        enroll,
        replaceExisting: true,
      });
      setLastResult(result);
      toast.success(result.message || (enroll ? "Face enrolled" : "Recognition done"));
      if (enroll) {
        await refreshProfile();
      }
      // Face-verified check-in when recognition succeeds
      if (!enroll && result.recognized) {
        try {
          await attendanceCheckIn({
            source: "face_recognition",
            notes: "Checked in via face recognition",
          });
          const summary = await fetchAttendanceSummary();
          setAttendanceSummary(summary);
          toast.success("Attendance checked in via face recognition");
        } catch (attErr) {
          // Already checked in is fine
          if (attErr?.response?.status !== 409) {
            toast.error(getErrorMessage(attErr));
          }
        }
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleManualCheckIn() {
    setAttendanceBusy(true);
    try {
      await attendanceCheckIn({ source: "manual" });
      const summary = await fetchAttendanceSummary();
      setAttendanceSummary(summary);
      toast.success("Checked in");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAttendanceBusy(false);
    }
  }

  async function handleManualCheckOut() {
    setAttendanceBusy(true);
    try {
      await attendanceCheckOut();
      const summary = await fetchAttendanceSummary();
      setAttendanceSummary(summary);
      toast.success("Checked out");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAttendanceBusy(false);
    }
  }

  if (loading && !user) {
    return (
      <div className="mx-auto max-w-2xl">
        <LoadingSpinner label="Loading profile…" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h2 className="font-display text-2xl font-bold">Profile</h2>
        <div className="card text-sm text-rose-600 dark:text-rose-400" role="alert">
          {error || "Profile unavailable."}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Profile</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your account and face recognition profile photo.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary !px-3 !py-1.5 text-xs"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="card space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 font-display text-xl font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
            {initials(user.full_name)}
          </div>
          <div>
            <p className="font-semibold">{user.full_name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        {user.bio && (
          <p className="text-sm text-slate-600 dark:text-slate-300">{user.bio}</p>
        )}

        <dl className="grid gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Status
            </dt>
            <dd className="mt-1 text-slate-700 dark:text-slate-200">
              {user.is_active ? "Active" : "Inactive"}
              {user.is_verified ? " · Verified" : " · Unverified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Face enrollment
            </dt>
            <dd className="mt-1 text-slate-700 dark:text-slate-200">
              {user.face_image_path ? "Enrolled" : "Not enrolled yet"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Last login
            </dt>
            <dd className="mt-1 text-slate-700 dark:text-slate-200">
              {formatDate(user.last_login_at)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Member since
            </dt>
            <dd className="mt-1 text-slate-700 dark:text-slate-200">
              {formatDate(user.created_at)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="card space-y-3">
        <h3 className="font-display text-sm font-semibold">Attendance</h3>
        <p className="text-xs text-slate-500">
          {attendanceSummary?.checked_in_today
            ? `Today: ${attendanceSummary.today_status || "present"}${
                attendanceSummary.today_check_out ? " (checked out)" : " (checked in)"
              } · ${attendanceSummary.present_days} present day(s) total`
            : `Not checked in today · ${attendanceSummary?.present_days ?? 0} present day(s) total`}
        </p>
        <div className="flex flex-wrap gap-2">
          {!attendanceSummary?.checked_in_today ? (
            <button
              type="button"
              className="btn-primary !px-3 !py-1.5 text-xs"
              onClick={handleManualCheckIn}
              disabled={attendanceBusy}
            >
              {attendanceBusy ? "Working…" : "Check in"}
            </button>
          ) : !attendanceSummary?.today_check_out ? (
            <button
              type="button"
              className="btn-secondary !px-3 !py-1.5 text-xs"
              onClick={handleManualCheckOut}
              disabled={attendanceBusy}
            >
              {attendanceBusy ? "Working…" : "Check out"}
            </button>
          ) : (
            <span className="text-xs text-slate-400">Attendance complete for today</span>
          )}
        </div>
      </div>

      <div className="card space-y-3">
        <h3 className="font-display text-sm font-semibold">Face recognition</h3>
        <p className="text-xs text-slate-500">
          Enroll a reference face or verify a capture against your enrolled photo.
          Successful recognition also checks you in for today.
        </p>

        <div className="overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-950">
          <video
            ref={videoRef}
            className={["aspect-video w-full object-cover", cameraOn ? "block" : "hidden"].join(
              " "
            )}
            muted
            playsInline
          />
          {!cameraOn && (
            <div className="flex aspect-video items-center justify-center text-xs text-slate-400">
              Camera preview
            </div>
          )}
        </div>

        {cameraError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{cameraError}</p>
        )}

        <div className="flex flex-wrap gap-2">
          {!cameraOn ? (
            <button
              type="button"
              className="btn-secondary !px-3 !py-1.5 text-xs"
              onClick={startCamera}
              disabled={busy}
            >
              Start camera
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary !px-3 !py-1.5 text-xs"
              onClick={stopCamera}
              disabled={busy}
            >
              Stop camera
            </button>
          )}
          <label className="btn-secondary !px-3 !py-1.5 text-xs cursor-pointer">
            Upload image
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={() => toast.success("Image selected")}
            />
          </label>
          <button
            type="button"
            className="btn-primary !px-3 !py-1.5 text-xs"
            onClick={() => runFaceAction(true)}
            disabled={busy}
          >
            {busy ? "Working…" : "Enroll face"}
          </button>
          <button
            type="button"
            className="btn-secondary !px-3 !py-1.5 text-xs"
            onClick={() => runFaceAction(false)}
            disabled={busy}
          >
            Recognize
          </button>
        </div>

        {lastResult && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-900">
            <p className="font-medium text-slate-700 dark:text-slate-200">
              {lastResult.message}
            </p>
            <p className="mt-1 text-slate-500">
              Face detected: {lastResult.face_detected ? "yes" : "no"} · Recognized:{" "}
              {lastResult.recognized ? "yes" : "no"} · Enrolled:{" "}
              {lastResult.enrolled ? "yes" : "no"} · Confidence:{" "}
              {Math.round((lastResult.confidence || 0) * 100)}%
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
