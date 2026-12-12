import { NextResponse } from "next/server";

// A sleeping HF Space can take a while to wake up and load the model.
export const maxDuration = 60;

const FLASK_URL = (process.env.FLASK_BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
// Only needed when the backend Space is private (Bearer token with read access).
const HF_TOKEN = process.env.HF_SPACE_TOKEN;
const TIMEOUT_MS = 55_000;

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (HF_TOKEN) headers.Authorization = `Bearer ${HF_TOKEN}`;

    const res = await fetch(`${FLASK_URL}/predict`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Flask backend error: ${errText}` },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Proxy error:", error);
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json(
      {
        error: timedOut
          ? "Prediction backend is still waking up. Please try again in a minute."
          : "Failed to connect to prediction backend. Is the Flask server running?",
      },
      { status: timedOut ? 504 : 502 },
    );
  }
}
