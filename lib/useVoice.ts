import { useEffect, useRef, useState } from "react";

export type VoiceState = "idle" | "recording" | "transcribing";

const MAX_RECORDING_MS = 60_000;

// Records with MediaRecorder (works in iOS Safari too) and transcribes through /api/transcribe (Groq Whisper).
export function useVoice(onText: (text: string) => void) {
  const [state, setState] = useState<VoiceState>("idle");
  const [error, setError] = useState("");
  const recRef = useRef<MediaRecorder | null>(null);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  });

  useEffect(
    () => () => {
      const rec = recRef.current;
      if (!rec) return;
      rec.onstop = null;
      if (rec.state !== "inactive") rec.stop();
      rec.stream.getTracks().forEach((t) => t.stop());
    },
    []
  );

  const transcribe = async (blob: Blob, ext: string) => {
    setState("transcribing");
    try {
      const body = new FormData();
      body.append("audio", blob, `speech.${ext}`);
      const res = await fetch("/api/transcribe", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Transcription failed. Try again.");
      if (data.text) onTextRef.current(data.text);
      else setError("Didn't catch that. Tap the mic and try again.");
    } catch (e) {
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Couldn't reach the voice service. Check your connection.");
    }
    setState("idle");
  };

  const toggle = async () => {
    if (state === "transcribing") return;
    if (recRef.current?.state === "recording") return recRef.current.stop();

    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return setError("Recording isn't supported here. Open Jarvis over HTTPS in Safari, Chrome or Edge.");
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setError("Microphone access was blocked. Allow it in your settings and try again.");
    }

    const mimeType = ["audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    const timer = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_RECORDING_MS);

    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop());
      recRef.current = null;
      const type = rec.mimeType || mimeType || "audio/webm";
      transcribe(new Blob(chunks, { type }), type.includes("mp4") ? "m4a" : "webm");
    };

    recRef.current = rec;
    rec.start();
    setState("recording");
  };

  return { state, error, toggle };
}
