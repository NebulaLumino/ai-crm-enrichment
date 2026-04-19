import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not set");
  return new OpenAI({ baseURL: "https://api.deepseek.com/v1", apiKey });
}

export async function POST(req: NextRequest) {
  try {
    const { input } = await req.json();
    if (!input?.trim()) {
      return NextResponse.json({ error: "Input is required." }, { status: 400 });
    }

    const client = getClient();

    const systemPrompt = `You are an expert CRM data enrichment and deduplication AI. Given a list of contact records, analyze them and provide:

1. ENRICHMENT: For each record, predict/enrich missing fields (job title, company size, industry, LinkedIn URL suggestion)
2. DUPLICATE GROUPS: Group records that appear to be the same person (fuzzy match)
3. MERGE RECOMMENDATIONS: For each duplicate group, suggest which fields to keep from which record
4. DATA QUALITY SCORE: Score each contact 1-100 on completeness/quality
5. STALE RECORD FLAGS: Flag records that appear outdated

Format as structured markdown with sections. Be specific and actionable.`;

    const completion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: input },
      ],
      temperature: 0.4,
      max_tokens: 2000,
    });

    const result = completion.choices[0]?.message?.content || "No result generated.";
    return NextResponse.json({ result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
