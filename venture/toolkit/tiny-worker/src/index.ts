// Why this file exists: runs the worker once, for real, on an OpenRouter free
// model with the key from .env. It saves trace.json and writes the model's
// answers into the test fixture so the tests can replay this real run with no key.

import { readFileSync, writeFileSync } from "node:fs";
import { runAgent, type ModelResponse } from "./loop.ts";
import { createOpenRouterCallModel } from "./openrouter.ts";

const TASK =
  "Suggest the stock item code for the supplier invoice line 'OAK BOARD 18MM 40 SHEETS 3,200.00' and say why.";

const SYSTEM =
  "You are a careful bookkeeping assistant for a furniture manufacturer. Before you suggest an item code, use the lookupStockItems tool to find it. If no item matches, say so plainly. Keep the answer short.";

// Free OpenRouter models cost nothing. The default is one that supports tool calling.
// Google and Z.ai free models were rate-limited on 27 December 2026, so Nvidia is the default.
const DEFAULT_MODEL = "nvidia/nemotron-3.5-super-vl:free";

// The model's answers from this run, saved for the tests.
const recorded: ModelResponse[] = [];

async function main(): Promise<void> {
  // Read .env if it exists. No extra package needed.
  try {
    process.loadEnvFile(new URL("../.env", import.meta.url));
  } catch {
    // No .env file. Use the environment as it is.
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error(
      "No OPENROUTER_API_KEY found. Put it in venture/toolkit/tiny-worker/.env (see .env.example).",
    );
    process.exit(1);
  }

  const model = process.env.MODEL_NAME ?? DEFAULT_MODEL;

  // The real model call, through the OpenRouter adapter.
  const openRouter = createOpenRouterCallModel(apiKey, model, SYSTEM);
  const callModel = async (
    messages: Parameters<typeof openRouter>[0],
    tools: Parameters<typeof openRouter>[1],
  ) => {
    const response = await openRouter(messages, tools);
    recorded.push(response);
    return response;
  };

  const result = await runAgent(TASK, model, callModel);

  // Save the trace: each call's tokens, cost and time. No key is in it.
  const trace = {
    provider: "openrouter",
    model,
    task: TASK,
    stopReason: result.stopReason,
    turns: result.turns,
    totalCostUsd: result.totalCostUsd,
    calls: result.trace,
  };
  writeFileSync(
    new URL("../trace.json", import.meta.url),
    JSON.stringify(trace, null, 2) + "\n",
  );

  // Replace the hand-made "answered" answers with this run's real answers.
  const fixturePath = new URL("../test/fixtures/recorded.json", import.meta.url);
  const fixtures = JSON.parse(readFileSync(fixturePath, "utf8")) as Record<string, unknown>;
  fixtures.answered = recorded;
  writeFileSync(fixturePath, JSON.stringify(fixtures, null, 2) + "\n");

  // Show the founder what happened, call by call.
  console.log(`\nTask: ${TASK}\nModel: ${model}\n`);
  for (const entry of result.trace) {
    const asked =
      entry.toolsAsked.length > 0 ? entry.toolsAsked.join(", ") : "(no tool)";
    console.log(
      `Call ${entry.turn}: stop reason=${entry.stopReason}; asked for ${asked}; ` +
        `${entry.inputTokens} input + ${entry.outputTokens} output tokens; ` +
        `cost $${entry.costUsd.toFixed(6)}; ${entry.durationMs} ms`,
    );
  }
  console.log(
    `\nStopped: ${result.stopReason} after ${result.turns} call(s), total $${result.totalCostUsd.toFixed(6)}.`,
  );
  console.log(`\nAnswer:\n${result.answer ?? "(no answer)"}\n`);
}

await main();
