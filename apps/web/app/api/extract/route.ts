// POST /api/extract  { text, mode }  ->  ExtractionResult
// Uses Claude when ANTHROPIC_API_KEY is set; otherwise falls back to heuristic
// extraction so the app is fully usable with zero configuration (REQUIREMENTS §5).
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import {
  buildExtractionPrompt,
  EXTRACTION_TOOL_SCHEMA,
  getMode,
  heuristicExtract,
  type ExtractionResult,
  type ModeId,
} from "@form-filler/core";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { text, mode } = (await req.json()) as { text?: string; mode?: ModeId };
  if (!text || !text.trim()) {
    return NextResponse.json({ error: "No text provided" }, { status: 400 });
  }
  const modeDef = getMode(mode ?? "visa");
  const fields = modeDef.fields;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(heuristicExtract(text, fields));
  }

  try {
    const client = new Anthropic({ apiKey });
    const model = process.env.ANTHROPIC_EXTRACT_MODEL ?? "claude-haiku-4-5-20251001";
    const msg = await client.messages.create({
      model,
      max_tokens: 2048,
      system: buildExtractionPrompt(fields),
      tools: [
        {
          name: "save_extracted_fields",
          description: "Return the structured fields extracted from the input text.",
          input_schema: EXTRACTION_TOOL_SCHEMA as unknown as Anthropic.Tool.InputSchema,
        },
      ],
      tool_choice: { type: "tool", name: "save_extracted_fields" },
      messages: [{ role: "user", content: text }],
    });

    const toolUse = msg.content.find((c) => c.type === "tool_use");
    if (!toolUse || toolUse.type !== "tool_use") {
      return NextResponse.json(heuristicExtract(text, fields));
    }
    const input = toolUse.input as Omit<ExtractionResult, "engine">;
    const allowed = new Set(fields.map((f) => f.key));
    const result: ExtractionResult = {
      fields: (input.fields ?? []).filter((f) => allowed.has(f.key)),
      unmapped: input.unmapped ?? [],
      engine: "claude",
    };
    return NextResponse.json(result);
  } catch (err) {
    // Never fail the user — degrade to heuristic.
    console.error("Claude extraction failed, falling back to heuristic:", err);
    return NextResponse.json(heuristicExtract(text, fields));
  }
}
