// Why this file exists: the agent loop. The model decides what to do next;
// this code runs the tools and enforces the caps the founder wrote.

import { costUsd, type Usage } from "./pricing.ts";
import { lookupStockItems, lookupStockItemsTool } from "./stock.ts";

// The two caps the founder sets. The run stops at whichever comes first.
export const MAX_TURNS = 5;
export const MAX_COST_USD = 0.05;

// The parts of the Messages API response that this worker reads.
export interface ModelContentBlock {
  type: string;
  text?: string;
  id?: string;
  name?: string;
  input?: unknown;
}

export interface ModelResponse {
  content: ModelContentBlock[];
  stop_reason: string | null;
  usage: Usage;
}

export type Message = { role: "user" | "assistant"; content: unknown };

// The real worker passes the Anthropic client. Tests pass a recorded replay.
export type CallModel = (
  messages: Message[],
  tools: unknown[],
) => Promise<ModelResponse>;

export interface TraceEntry {
  turn: number;
  stopReason: string | null;
  toolsAsked: string[];
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  durationMs: number;
}

export type LoopStopReason = "answered" | "turn_cap" | "dollar_cap";

export interface RunResult {
  answer: string | null;
  stopReason: LoopStopReason;
  turns: number;
  totalCostUsd: number;
  trace: TraceEntry[];
  messages: Message[];
}

// The tools the model may ask for.
const TOOLS = [lookupStockItemsTool];

// Tool name to function. Only tools in this list can run, whatever the model asks.
const TOOL_FUNCTIONS: Record<string, (input: unknown) => string> = {
  [lookupStockItemsTool.name]: (input) => lookupStockItems(input as { search: string }),
};

export interface Limits {
  maxTurns: number;
  maxCostUsd: number;
}

export async function runAgent(
  task: string,
  model: string,
  callModel: CallModel,
  limits: Limits = { maxTurns: MAX_TURNS, maxCostUsd: MAX_COST_USD },
): Promise<RunResult> {
  const messages: Message[] = [{ role: "user", content: task }];
  const trace: TraceEntry[] = [];
  let totalCostUsd = 0;
  let answer: string | null = null;
  let stopReason: LoopStopReason | null = null;
  let turn = 0;

  while (turn < limits.maxTurns) {
    // Check the dollar cap BEFORE the next call. One call can cost up to a
    // cent, so the run can pass the cap by that much, but not by more.
    if (totalCostUsd >= limits.maxCostUsd) {
      stopReason = "dollar_cap";
      break;
    }

    turn += 1;
    const started = Date.now();
    const response = await callModel(messages, TOOLS);
    const durationMs = Date.now() - started;

    const cost = costUsd(model, response.usage);
    totalCostUsd += cost;

    const toolUses = response.content.filter((block) => block.type === "tool_use");
    trace.push({
      turn,
      stopReason: response.stop_reason,
      toolsAsked: toolUses.map((block) => block.name ?? "unknown"),
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      costUsd: cost,
      durationMs,
    });

    // Record the model's turn in the conversation.
    messages.push({ role: "assistant", content: response.content });

    // The stop reason decides whether the job is done, not the text.
    if (response.stop_reason !== "tool_use") {
      answer =
        response.content
          .filter((block) => block.type === "text")
          .map((block) => block.text ?? "")
          .join("\n")
          .trim() || null;
      stopReason = "answered";
      break;
    }

    // Run every tool the model asked for, and send all the results back together.
    const results = toolUses.map((block) => {
      const fn = TOOL_FUNCTIONS[block.name ?? ""];
      if (!fn) {
        return {
          type: "tool_result",
          tool_use_id: block.id,
          content: `Unknown tool: ${block.name}`,
          is_error: true,
        };
      }
      try {
        return { type: "tool_result", tool_use_id: block.id, content: fn(block.input) };
      } catch (error) {
        return {
          type: "tool_result",
          tool_use_id: block.id,
          content: `Tool failed: ${(error as Error).message}`,
          is_error: true,
        };
      }
    });
    messages.push({ role: "user", content: results });
  }

  return {
    answer,
    stopReason: stopReason ?? "turn_cap",
    turns: turn,
    totalCostUsd,
    trace,
    messages,
  };
}
