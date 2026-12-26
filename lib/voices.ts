import { useSyncExternalStore } from "react";

// The Web Speech API has no gender field, so female voices are matched by their well-known names.
const FEMALE =
  /\b(female|samantha|karen|moira|tessa|fiona|victoria|zira|susan|serena|kate|allison|ava|nicky|joanna|salli|kimberly|kendra|aria|jenny|libby|sonia|natasha|catherine|martha|veena|google us english)\b/i;
const HIGH_QUALITY = /premium|enhanced|natural|neural|google/i;

export const isFemale = (v: SpeechSynthesisVoice) => FEMALE.test(v.name);

let cache: SpeechSynthesisVoice[] = [];
const EMPTY: SpeechSynthesisVoice[] = [];

const load = () => {
  cache = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
};

// Voices load asynchronously in most browsers; `voiceschanged` fires when they arrive.
const subscribe = (onChange: () => void) => {
  if (typeof speechSynthesis === "undefined") return () => {};
  const handler = () => {
    load();
    onChange();
  };
  load();
  speechSynthesis.addEventListener("voiceschanged", handler);
  return () => speechSynthesis.removeEventListener("voiceschanged", handler);
};

export const useVoices = () => useSyncExternalStore(subscribe, () => cache, () => EMPTY);

// Saved choice if still installed, else the clearest female English voice, else anything English.
export function pickVoice(voices: SpeechSynthesisVoice[], voiceURI?: string) {
  const saved = voiceURI && voices.find((v) => v.voiceURI === voiceURI);
  if (saved) return saved;
  const female = voices.filter(isFemale);
  return female.find((v) => HIGH_QUALITY.test(v.name)) ?? female[0] ?? voices[0];
}

// Vocabulary: the voice chosen in Settings, else Indian, then British, then American English.
export function pickVocabVoice(voices: SpeechSynthesisVoice[], voiceURI?: string) {
  const lang = (code: string) => voices.find((v) => v.lang.replace("_", "-").toLowerCase() === code);
  return (voiceURI && voices.find((v) => v.voiceURI === voiceURI)) || lang("en-in") || lang("en-gb") || lang("en-us") || voices[0];
}
