const GROQ_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const MAX_BYTES = 10 * 1024 * 1024;

const fail = (error: string, status: number) => Response.json({ error }, { status });

// Proxies recorded audio to Groq Whisper so the API key never reaches the browser.
// shortcut: no auth or rate limit, anyone who can reach this URL spends your Groq quota; add both before a public launch.
export async function POST(request: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return fail("Voice isn't configured yet: set GROQ_API_KEY on the server.", 500);

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || !audio.size) return fail("No audio received.", 400);
  if (audio.size > MAX_BYTES) return fail("Recording is too long. Keep it under a minute.", 413);
  if (!/^(audio|video)\//.test(audio.type)) return fail("Unsupported audio format.", 415);

  const body = new FormData();
  body.append("file", audio, audio.name || "speech.webm");
  body.append("model", "whisper-large-v3-turbo");
  body.append("language", "en");
  body.append("response_format", "json");

  let res: Response;
  try {
    res = await fetch(GROQ_URL, { method: "POST", headers: { Authorization: `Bearer ${key}` }, body });
  } catch {
    return fail("Couldn't reach the voice service.", 502);
  }

  if (!res.ok) {
    console.error("Groq transcription failed", res.status, await res.text().catch(() => ""));
    return fail(res.status === 429 ? "Voice limit reached. Try again in a minute." : "Transcription failed. Try again.", 502);
  }

  const data = await res.json();
  return Response.json({ text: String(data.text ?? "").trim() });
}
