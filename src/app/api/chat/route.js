export const runtime = 'edge';

export async function POST(req) {
  try {
    const apiKey = req.headers.get("x-api-key");
    if (!apiKey) return new Response("Missing API key", { status: 401 });

    const { messages, context, model, prompt } = await req.json();

    const systemMessage = {
      role: "system",
      content: `${prompt}\n\nHere is the recent context of the live conversation:\n${context}`
    };

    const apiMessages = [systemMessage, ...messages];

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: model,
        messages: apiMessages,
        stream: true,
        temperature: 0.7,
        max_tokens: 1024
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(errorText);
      return new Response("Failed to fetch chat", { status: 500 });
    }

    // Creating a readable stream to forward the streaming chunks to the client natively
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const parser = createEventStreamParser();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          // Decode the chunk
          const chunk = decoder.decode(value, { stream: true });
          const events = parser(chunk);
          for (const ev of events) {
            if (ev.data === '[DONE]') {
              controller.close();
              return;
            }
            try {
              const parsed = JSON.parse(ev.data);
              const content = parsed.choices[0]?.delta?.content;
              if (content) {
                controller.enqueue(new TextEncoder().encode(content));
              }
            } catch (e) {
              // skip unparseable
            }
          }
        }
        controller.close();
      }
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache"
      }
    });

  } catch (error) {
    console.error("Chat API Error:", error);
    return new Response(error.message, { status: 500 });
  }
}

// Helper to parse Server-Sent Events (SSE) stream format commonly used in OpenAI-compatible APIs
function createEventStreamParser() {
  let buffer = '';
  return function parseChunk(chunk) {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop() || ''; // Keep the incomplete line in the buffer
    
    const events = [];
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim();
        events.push({ data });
      }
    }
    return events;
  };
}
