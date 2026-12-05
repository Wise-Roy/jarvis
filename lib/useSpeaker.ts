import { useEffect, useState } from "react";
import { pickVoice, useVoices } from "./voices";

// Text-to-speech via the browser's speechSynthesis. Calling speak() with the active id stops it.
export function useSpeaker(voiceURI?: string) {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const voices = useVoices();

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const speak = (id: string, text: string) => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    if (speakingId === id) return setSpeakingId(null);
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(voices, voiceURI);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-US";
    u.onend = u.onerror = () => setSpeakingId((cur) => (cur === id ? null : cur));
    setSpeakingId(id);
    synth.speak(u);
  };

  return { speakingId, speak };
}
