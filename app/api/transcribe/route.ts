const DEEPGRAM_URL = "https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&language=en";
const MAX_BYTES = 10 * 1024 * 1024;

const fail = (error: string, status: number) => Response.json({ error }, { status });

// Proxies recorded audio to Deepgram so the API key never reaches the browser.
// shortcut: no auth or rate limit, anyone who can reach this URL spends your Deepgram credit; add both before a public launch.
export async function POST(request: Request) {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key) return fail("Voice isn't configured yet: set DEEPGRAM_API_KEY on the server.", 500);

  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || !audio.size) return fail("No audio received.", 400);
  if (audio.size > MAX_BYTES) return fail("Recording is too long. Keep it under a minute.", 413);
  if (!/^(audio|video)\//.test(audio.type)) return fail("Unsupported audio format.", 415);

  let res: Response;
  try {
    res = await fetch(DEEPGRAM_URL, {
      method: "POST",
      headers: { Authorization: `Token ${key}`, "Content-Type": audio.type },
      body: audio,
    });
  } catch {
    return fail("Couldn't reach the voice service.", 502);
  }

  if (!res.ok) {
    console.error("Deepgram transcription failed", res.status, await res.text().catch(() => ""));
    return fail(res.status === 429 ? "Voice limit reached. Try again in a minute." : "Transcription failed. Try again.", 502);
  }

  const data = await res.json();
  return Response.json({ text: String(data.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "").trim() });
}
