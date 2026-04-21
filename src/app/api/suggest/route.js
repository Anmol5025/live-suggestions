import { NextResponse } from 'next/server';

export const runtime = 'edge';

export async function POST(req) {
  try {
    const apiKey = req.headers.get("x-api-key");
    if (!apiKey) return NextResponse.json({ error: "Missing API key" }, { status: 401 });

    const { context, model, prompt } = await req.json();

    const systemMessage = `${prompt}\n\nPlease output ONLY a JSON object containing a "suggestions" array. For example: { "suggestions": [ { "type": "Question", "text": "What do you mean?" } ] }`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: "system", content: systemMessage },
          { role: "user", content: `Recent context:\n\n${context}` }
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
        max_tokens: 512
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(errorText);
      throw new Error("Failed to fetch suggestions");
    }

    const data = await response.json();
    const contentStr = data.choices[0]?.message?.content;
    
    let parsedResult = [];
    try {
      const parsed = JSON.parse(contentStr);
      parsedResult = parsed.suggestions || [];
    } catch (e) {
      console.error("JSON parse error:", e);
      // Fallback fallback if model ignores format
    }

    return NextResponse.json(parsedResult);

  } catch (error) {
    console.error("Suggest API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
