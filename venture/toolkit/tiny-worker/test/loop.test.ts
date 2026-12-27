// Why this file exists: proves the loop works from recorded model answers,
// with no key, no network and no cost.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAX_TURNS, runAgent, type Message, type ModelResponse } from "../src/loop.ts";

const MODEL = "claude-sonnet-5-6";
const TASK = "Suggest a stock item code for 'OAK BOARD 18MM' and say why.";

const fixtures = JSON.parse(
  readFileSync(new URL("./fixtures/recorded.json", import.meta.url), "utf8"),
) as Record<string, ModelResponse[]>;

// A stand-in model: reads the recorded answers in order and keeps a copy of
// what the loop sent, so the test can check the tool result went back.
function replay(responses: ModelResponse[]) {
  let calls = 0;
  let lastSent: Message[] = [];
  const callModel = async (messages: Message[]) => {
    lastSent = structuredClone(messages);
    const response = responses[calls];
    if (!response) throw new Error("The loop asked for more answers than the fixture holds.");
    calls += 1;
    return structuredClone(response);
  };
  return { callModel, lastSent: () => lastSent, calls: () => calls };
}

describe("tiny worker loop", () => {
  it("calls the tool once with the right input and stops for the model's answer", async () => {
    // No key is needed, and none is present.
    delete process.env.OPENROUTER_API_KEY;

    const model = replay(fixtures.answered);
    const result = await runAgent(TASK, MODEL, model.callModel);

    expect(result.stopReason).toBe("answered");
    expect(result.turns).toBe(2);
    expect(result.answer).toContain("RAW-OAK-18");
    expect(result.totalCostUsd).toBeGreaterThan(0);
    expect(result.totalCostUsd).toBeLessThan(0.05);

    // Call 1: the model asked for the tool. Call 2: it answered.
    expect(result.trace).toHaveLength(2);
    expect(result.trace[0].stopReason).toBe("tool_use");
    expect(result.trace[0].toolsAsked).toEqual(["lookupStockItems"]);
    expect(result.trace[1].stopReason).toBe("end_turn");
    expect(result.trace[1].toolsAsked).toEqual([]);

    // The tool ran with the model's input, and its result went back to the model.
    const lastSent = model.lastSent();
    const toolResult = (lastSent[2].content as Array<{ content: string }>)[0];
    const toolOutput = JSON.parse(toolResult.content) as {
      search: string;
      matches: Array<{ code: string }>;
    };
    expect(toolOutput.search.toLowerCase()).toContain("oak");
    expect(toolOutput.matches.map((item) => item.code)).toContain("RAW-OAK-18");
  });

  it("stops at the turn cap when the model keeps asking for the tool", async () => {
    delete process.env.OPENROUTER_API_KEY;

    const model = replay(fixtures["keeps-asking"]);
    const result = await runAgent(TASK, MODEL, model.callModel);

    expect(result.stopReason).toBe("turn_cap");
    expect(result.turns).toBe(MAX_TURNS);
    expect(model.calls()).toBe(MAX_TURNS);
    expect(result.answer).toBeNull();
    expect(result.trace).toHaveLength(MAX_TURNS);
    expect(result.totalCostUsd).toBeLessThan(0.05);
  });

  it("sends an error result for an unknown tool and keeps going", async () => {
    delete process.env.OPENROUTER_API_KEY;

    const unknownTool: ModelResponse = {
      content: [
        { type: "tool_use", id: "toolu_x", name: "deleteEverything", input: {} },
      ],
      stop_reason: "tool_use",
      usage: { input_tokens: 100, output_tokens: 10 },
    };
    const final: ModelResponse = {
      content: [{ type: "text", text: "I cannot do that." }],
      stop_reason: "end_turn",
      usage: { input_tokens: 150, output_tokens: 10 },
    };

    const model = replay([unknownTool, final]);
    const result = await runAgent(TASK, MODEL, model.callModel);

    expect(result.stopReason).toBe("answered");
    const toolResult = (
      model.lastSent()[2].content as Array<{ is_error?: boolean; content: string }>
    )[0];
    expect(toolResult.is_error).toBe(true);
    expect(toolResult.content).toContain("Unknown tool");
  });

  it("stops at the dollar cap before a call that would pass it", async () => {
    delete process.env.OPENROUTER_API_KEY;

    // One call with a million input tokens costs $2, far over the 5-cent cap.
    const expensive: ModelResponse = {
      content: [
        {
          type: "tool_use",
          id: "toolu_expensive",
          name: "lookupStockItems",
          input: { search: "oak" },
        },
      ],
      stop_reason: "tool_use",
      usage: { input_tokens: 1_000_000, output_tokens: 0 },
    };

    const model = replay([expensive, expensive]);
    const result = await runAgent(TASK, MODEL, model.callModel);

    expect(result.stopReason).toBe("dollar_cap");
    expect(result.turns).toBe(1);
    expect(model.calls()).toBe(1);
    expect(result.totalCostUsd).toBeGreaterThanOrEqual(0.05);
  });
});
