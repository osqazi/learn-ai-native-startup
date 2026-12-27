Done when: venture/toolkit/tiny-worker/ runs one tool in a loop with a 5-turn cap and a 5-cent cap; one real run writes trace.json with no key in it; and the fixture tests pass with no key, including the turn-cap test.

# Step 2 notes: How AI Workers Work

## What I did

I built `venture/toolkit/tiny-worker/`, a small TypeScript project (strict mode, Node 24, Vitest):

- **Tool:** `src/stock.ts` has a made-up stock list for a furniture manufacturer and the tool `lookupStockItems` (its name, description, inputs, and the function that searches it). Step 2 uses `lookupCategories` for Ledger Desk; this is my MetaLog version.
- **Loop:** `src/loop.ts` sends the task, runs the tool when the model asks, sends the result back in one user message, and stops on the model's answer, after 5 turns, or when the cost reaches 5 cents (checked before each call). Each call writes its input tokens, output tokens, cost and time to `trace.json`.
- **Model call:** `src/openrouter.ts` calls an OpenRouter free model (`nvidia/nemotron-3.5-super-vl:free`), because I have no Anthropic key yet. It changes my messages into the format OpenRouter uses, and the answer back into the format my loop reads, so the loop, caps and tests stay the same.
- **Tests:** `test/loop.test.ts` and `test/openrouter.test.ts` use recorded answers and a fake `fetch`, so they need no key and no network (7 tests). Typecheck: `npm run typecheck`.

To run it: `cd venture/toolkit/tiny-worker`, put my key in `.env` (see `.env.example`), and run `npm run run`. To test: `npm test`.

### Run result (27 December 2026)

- Real run: 2 calls. Call 1 asked for `lookupStockItems` (`tool_use`, 405 input + 89 output tokens). Call 2 answered `RAW-OAK-18` (`end_turn`, 487 input + 208 output tokens). Stopped: answered. Total cost $0.00. Trace in `venture/toolkit/tiny-worker/trace.json`.
- The first two free models (`google/gemma-4-31b-it:free` and `z-ai/glm-5.3:free`) returned HTTP 429 (upstream rate limit on the shared free pool).
- Daily limit in place of a Console spending limit: OpenRouter free models allow 20 requests per minute and 50 requests per UTC day (with fewer than 10 credits bought). Checked 27 December 2026 at https://openrouter.ai/docs/api-reference/limits. Free models cost $0, so the 5-turn cap stops the run; the 5-cent cap stays in the code and in the tests.
- When I get an Anthropic key, I will make a Console workspace for this academy with a monthly spending limit, add `ANTHROPIC_API_KEY` to `venture/toolkit/tiny-worker/.env`, add an Anthropic adapter beside `src/openrouter.ts`, and run the worker once on Claude.

## Six words

- **Model:** the AI program that reads my task and the conversation and writes the next step, as text or as a request to use a tool. It cannot run code or touch records by itself.
- **Token:** a small piece of text that the provider counts, about three quarters of an English word. Input tokens are what I send. Output tokens are what the model writes. Both make up the cost.
- **Tool:** a function in my code with a name, a description and the inputs it accepts. The model asks for it by name. My code checks that name against its short list of allowed tools, runs the function, and sends the text result back.
- **Agent loop:** the code that sends the task, runs the tool when the model asks, sends the result back, and repeats until the model answers or a cap stops it (here: 5 turns and 5 cents).
- **MCP server:** a service that offers MetaLog's tools to AI apps such as Claude and ChatGPT in one standard way, so those apps can run the loop and call my tools, with each user signed in to their own company. My tiny worker has no MCP server yet.
- **AI Worker:** a model inside a loop with limits and approved tools that does a job on a company's records and stops at the limits or before a change. My tiny worker (one tool and one loop) is a small first part of one.

## Dr. Gilsdorf rounds

Round 1: correctness 8.5/10; safety, tenant isolation and privacy 9.5/10; clarity 9/10. Evidence: the real run trace (2 calls, answered, $0), 3 tests passing, typecheck passing, and work-checker stepcheck passing on files, secrets and personal details. What was missing: the OpenRouter adapter had no test, `test/loop.test.ts` cleared the wrong key name, the fixture note still said "hand-made example", and the unknown-tool path was untested.

I fixed those gaps: I added `test/openrouter.test.ts` (3 tests with a fake `fetch` for the request format, tool-result translation and HTTP 429 error), added an unknown-tool test to `test/loop.test.ts`, and fixed the key name and the fixture note.

Round 2: correctness 9.5/10; safety, tenant isolation and privacy 9.5/10; clarity 9.5/10. Evidence: 7 tests pass with no key (`test/loop.test.ts` 4, `test/openrouter.test.ts` 3), typecheck passes, the real trace is unchanged, and the fixture note and key name are fixed. Not done yet: I have no paid-model run because I have no Anthropic key yet, and the 5-cent cap is proven only by a test because the free model costs $0. No second AI reviewed the work; the academy asks for that at milestone steps.

## What I would do differently

I would get the Anthropic key first, so the one real run uses Claude and I can see the 5-cent cap work on a paid model. I would also check the free models' daily limits and rate limits before I pick one for the real run.

## Practice

Practice: 11 of 11 (1 C, 2 C, 3 B, 4 A, 5 A, 6 C, 7 B D, 8 C, 9 D, 10 B, 11 A)
Missed: none

## Reflection

- What I learned: the model can only ask for a tool, and my code decides if it runs and stops the loop at 5 turns or 5 cents. When I broke the turn cap on purpose, the test failed, and that showed me the test really guards it.
- What was hard, and how I got past it: I had no Anthropic key, and the first two free models failed with rate-limit errors. I got past it with one small adapter for OpenRouter and a free Nvidia model, then ran the worker once for real.
- What I will learn next on my own: how to connect this worker to a real database and an MCP server, and how to check a user's role and approval before the worker changes any record.
