// The one LLM client. Server-only (reads ADAPTION_API_KEY); import it from route handlers, never from client components.
// Adaption's OpenAI-compatible Chat Completions: https://docs.adaptionlabs.ai/api/resources/chat/subresources/completions/methods/create
// Plain fetch instead of the openai SDK: it is one POST, and openai@7 needs Node 22.

const ENDPOINT = "https://api.prod.adaptionlabs.ai/api/v1/chat/completions";
const MODEL = "qwen3.5-397b"; // hosted open model listed at https://docs.adaptionlabs.ai/inference-stacks/models/

export type Message = { role: "system" | "user" | "assistant"; content: string };

/** Asks the model for JSON matching `schema` (strict json_schema, store:false).
 *  Returns null when ADAPTION_API_KEY is missing or anything fails, so callers fall back to their offline path. */
export async function chatJSON<T>(name: string, schema: object, messages: Message[]): Promise<T | null> {
  const key = process.env.ADAPTION_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        messages,
        store: false,
        temperature: 0,
        max_completion_tokens: 2000, // includes reasoning tokens
        response_format: { type: "json_schema", json_schema: { name, schema, strict: true } },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const data = await res.json();
    return JSON.parse(data.choices[0].message.content) as T;
  } catch (e) {
    console.error("[llm]", e);
    return null;
  }
}
