// Why this file exists: proves the OpenRouter adapter translates both ways,
// with a fake fetch, so no key and no network are needed.

import { afterEach, describe, expect, it, vi } from "vitest";
import { createOpenRouterCallModel } from "../src/openrouter.ts";
import type { Message } from "../src/loop.ts";
import { lookupStockItemsTool } from "../src/stock.ts";

// A fake fetch: each test sets what OpenRouter would answer.
function stubFetch(answer: unknown, status = 200) {
  const calls: Array<{ body: Record<string, any>; headers: Record<string, string> }> = [];
  globalThis.fetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
    calls.push({
      body: JSON.parse(String(init?.body)),
      headers: (init?.headers ?? {}) as Record<string, string>,
    });
    return new Response(JSON.stringify(answer), { status });
  }) as typeof fetch;
  return calls;
}

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("openrouter adapter", () => {
  it("sends system text, tools and the key, and turns a tool call into loop shape", async () => {
    const calls = stubFetch({
      choices: [
        {
          message: {
            content: null,
            tool_calls: [
              {
                id: "call_1",
                function: { name: "lookupStockItems", arguments: '{"search":"oak board"}' },
              },
            ],
          },
          finish_reason: "tool_calls",
        },
      ],
      usage: { prompt_tokens: 405, completion_tokens: 89 },
    });

    const callModel = createOpenRouterCallModel("test-key", "model:free", "System text.");
    const answer = await callModel([{ role: "user", content: "Find oak board." }], [
      lookupStockItemsTool,
    ]);

    // What went to OpenRouter: system message, user task, tool in function format, auth header.
    expect(calls[0].headers.Authorization).toBe("Bearer test-key");
    expect(calls[0].body.model).toBe("model:free");
    expect(calls[0].body.messages[0]).toEqual({ role: "system", content: "System text." });
    expect(calls[0].body.messages[1]).toEqual({ role: "user", content: "Find oak board." });
    expect(calls[0].body.tools[0].function.name).toBe("lookupStockItems");

    // What came back to the loop: the same shapes the loop uses for Anthropic.
    expect(answer.stop_reason).toBe("tool_use");
    expect(answer.usage).toEqual({ input_tokens: 405, output_tokens: 89 });
    expect(answer.content[0]).toEqual({
      type: "tool_use",
      id: "call_1",
      name: "lookupStockItems",
      input: { search: "oak board" },
    });
  });

  it("sends an assistant tool call and its tool result back in chat format", async () => {
    const calls = stubFetch({
      choices: [{ message: { content: "RAW-OAK-18 fits." }, finish_reason: "stop" }],
      usage: { prompt_tokens: 487, completion_tokens: 20 },
    });

    const conversation: Message[] = [
      { role: "user", content: "Find oak board." },
      {
        role: "assistant",
        content: [
          { type: "tool_use", id: "call_1", name: "lookupStockItems", input: { search: "oak" } },
        ],
      },
      {
        role: "user",
        content: [{ type: "tool_result", tool_use_id: "call_1", content: '{"matches":[]}' }],
      },
    ];

    const callModel = createOpenRouterCallModel("test-key", "model:free", "System text.");
    const answer = await callModel(conversation, [lookupStockItemsTool]);

    const sent = calls[0].body.messages;
    expect(sent[2].role).toBe("assistant");
    expect(sent[2].tool_calls[0].function.name).toBe("lookupStockItems");
    expect(sent[3]).toEqual({ role: "tool", tool_call_id: "call_1", content: '{"matches":[]}' });

    expect(answer.stop_reason).toBe("end_turn");
    expect(answer.content[0]).toEqual({ type: "text", text: "RAW-OAK-18 fits." });
  });

  it("throws a clear error on a rate limit (HTTP 429)", async () => {
    stubFetch({ error: { message: "rate limited" } }, 429);
    const callModel = createOpenRouterCallModel("test-key", "model:free", "System text.");
    await expect(
      callModel([{ role: "user", content: "Find oak board." }], [lookupStockItemsTool]),
    ).rejects.toThrow(/429/);
  });
});
