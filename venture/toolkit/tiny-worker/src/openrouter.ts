// Why this file exists: OpenRouter speaks the OpenAI chat format, not the
// Anthropic Messages format that loop.ts uses. This adapter translates the
// conversation in both directions, so the loop, its caps and its tests stay
// the same.

import type { CallModel, Message, ModelContentBlock, ModelResponse } from "./loop.ts";

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

// Our tool list (name, description, input_schema) to OpenRouter's function format.
function toOpenRouterTools(tools: unknown[]) {
  return (tools as Array<{ name: string; description: string; input_schema: unknown }>).map(
    (tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.input_schema,
      },
    }),
  );
}

// Our conversation (user text, assistant blocks, tool results) to OpenRouter messages.
function toOpenRouterMessages(system: string, messages: Message[]) {
  const out: unknown[] = [{ role: "system", content: system }];

  for (const message of messages) {
    if (message.role === "assistant") {
      const blocks = message.content as ModelContentBlock[];
      const text = blocks
        .filter((block) => block.type === "text")
        .map((block) => block.text ?? "")
        .join("\n");
      const toolCalls = blocks
        .filter((block) => block.type === "tool_use")
        .map((block) => ({
          id: block.id,
          type: "function",
          function: { name: block.name, arguments: JSON.stringify(block.input ?? {}) },
        }));
      out.push({
        role: "assistant",
        content: text || null,
        ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
      });
      continue;
    }

    if (typeof message.content === "string") {
      out.push({ role: "user", content: message.content });
      continue;
    }

    // A user message that carries tool results: one "tool" message for each.
    for (const block of message.content as Array<{
      type: string;
      tool_use_id?: string;
      content?: string;
      is_error?: boolean;
    }>) {
      if (block.type === "tool_result") {
        out.push({
          role: "tool",
          tool_call_id: block.tool_use_id,
          content: block.is_error ? `Error: ${block.content}` : block.content,
        });
      } else {
        out.push({ role: "user", content: block.content });
      }
    }
  }

  return out;
}

// One OpenRouter answer in our ModelResponse shape, so the loop cannot tell
// which provider it came from.
interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        id: string;
        function: { name: string; arguments: string };
      }>;
    };
    finish_reason?: string | null;
  }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

function toModelResponse(raw: OpenRouterResponse): ModelResponse {
  const choice = raw.choices?.[0];
  if (!choice?.message) {
    throw new Error("OpenRouter returned no answer: " + JSON.stringify(raw).slice(0, 300));
  }

  const content: ModelContentBlock[] = [];
  if (choice.message.content) {
    content.push({ type: "text", text: choice.message.content });
  }
  for (const call of choice.message.tool_calls ?? []) {
    let input: unknown;
    try {
      input = JSON.parse(call.function.arguments || "{}");
    } catch {
      // Bad JSON from the model: keep it as text, so the tool call fails softly.
      input = { search: "" };
    }
    content.push({
      type: "tool_use",
      id: call.id,
      name: call.function.name,
      input,
    });
  }

  // OpenRouter's finish_reason to the stop_reason words loop.ts checks.
  const finish = choice.finish_reason;
  const stop_reason =
    finish === "tool_calls" ? "tool_use" : finish === "length" ? "max_tokens" : "end_turn";

  return {
    content,
    stop_reason,
    usage: {
      input_tokens: raw.usage?.prompt_tokens ?? 0,
      output_tokens: raw.usage?.completion_tokens ?? 0,
    },
  };
}

// The function loop.ts calls: one real request to OpenRouter.
export function createOpenRouterCallModel(
  apiKey: string,
  model: string,
  system: string,
): CallModel {
  return async (messages, tools) => {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "MetaLog tiny-worker",
      },
      body: JSON.stringify({
        model,
        messages: toOpenRouterMessages(system, messages),
        tools: toOpenRouterTools(tools),
        max_tokens: 1024,
        usage: { include: true },
      }),
      signal: AbortSignal.timeout(90_000),
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`OpenRouter request failed (${response.status}): ${text.slice(0, 500)}`);
    }
    return toModelResponse(JSON.parse(text) as OpenRouterResponse);
  };
}
