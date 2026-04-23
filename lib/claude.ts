// Client-side helpers for calling /api/claude.
//
// Use `callClaude` for one-shot results where you just want the final text.
// Use `streamClaude` when you want to render Claude's reply as it arrives
// (feels much faster to users on longer outputs).

import { readDataStream } from "ai";

async function openStream(
  prompt: string,
  systemPrompt?: string,
  model?: string,
): Promise<Response> {
  const res = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, systemPrompt, model }),
  });

  if (!res.ok) {
    let message = `Claude request failed with status ${res.status}.`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // Response wasn't JSON; keep the default message.
    }
    throw new Error(message);
  }

  if (!res.body) {
    throw new Error("Claude response had no body.");
  }

  return res;
}

/** Calls Claude and returns the full concatenated text when the stream ends. */
export async function callClaude(
  prompt: string,
  systemPrompt?: string,
  model?: string,
): Promise<string> {
  let full = "";
  await streamClaude(prompt, systemPrompt, (chunk) => { full += chunk; }, model);
  return full;
}

/** Streams Claude's reply, invoking `onChunk` with each text delta as it arrives. */
export async function streamClaude(
  prompt: string,
  systemPrompt: string | undefined,
  onChunk: (chunk: string) => void,
  model?: string,
): Promise<void> {
  const res = await openStream(prompt, systemPrompt, model);
  const reader = res.body!.getReader();

  for await (const { type, value } of readDataStream(reader)) {
    if (type === "text" && typeof value === "string") {
      onChunk(value);
    }
  }
}
