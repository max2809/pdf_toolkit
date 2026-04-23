// POST /api/claude — streams text from Claude via the Vercel AI SDK.
//
// How participants call this from a tool page:
//
//   import { streamClaude, callClaude } from "@/lib/claude";
//
//   // One-shot (await full response):
//   const text = await callClaude("Summarise this: ...", "You are a helpful editor.");
//
//   // Streaming (update UI as chunks arrive):
//   await streamClaude(
//     "Summarise this: ...",
//     "You are a helpful editor.",
//     (chunk) => setOutput((prev) => prev + chunk),
//   );
//
// Request body shape: { prompt: string, systemPrompt?: string }

import { anthropic } from "@ai-sdk/anthropic";
import { streamText } from "ai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type ClaudeRequestBody = {
  prompt?: unknown;
  systemPrompt?: unknown;
  model?: unknown;
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ClaudeRequestBody;

    if (typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
      return NextResponse.json(
        { error: "Missing required field: prompt (string)." },
        { status: 400 },
      );
    }

    const systemPrompt =
      typeof body.systemPrompt === "string" ? body.systemPrompt : undefined;

    const model =
      typeof body.model === "string" ? body.model : "claude-sonnet-4-5";

    const result = await streamText({
      model: anthropic(model),
      system: systemPrompt,
      prompt: body.prompt,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
