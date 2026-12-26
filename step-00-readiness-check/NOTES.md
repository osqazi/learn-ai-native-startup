Done when: My fork is cloned and opened in Claude Code (or Codex), which never commits or pushes; NOTES.md answers the four founder checks; and I know whether I start at step 1 or step 7.

Route: On my own
Hours: in class 0 · at home 0 · with real people 0 · total 0

# Step 00 notes: Are You Ready? Readiness Check

## Founder checks

### A. Time for real people

I can give about 10 hours a week, 3 of which are during customers' working hours (Mon–Fri, 2–4 pm local).

### B. Accounts and money

Monthly budget: $20 for model calls and a domain. I have a Claude plan with Code and a GitHub account. I will also use OpenCode as a free open-source option.

### C. Your venture

My company would do monthly bookkeeping and the monthly close for small retailers. For whom: shop owners who need simple, reliable books.

### D. Your partner or committed expert

AI expert for now, still looking. I work solo.

## Toolkit tests

### 1. Direct Claude Code (or Codex) from a spec and failure tests

Pass.

### 2. Read a short TypeScript file

Pass.

### 3. Branch, commit and push in GitHub Desktop

Pass.

### 4. Deploy a Worker that reads a Neon table

Pass. Deployed a Worker that returned {"count":3} from a Neon table; .dev.vars was git-ignored and no connection string was committed; deleted the Worker and the database afterwards.

### 5. Explain an agent loop, a tool and an MCP server

Pass. Wrote one or two sentences on model call, token, tool, agent loop, MCP server and AI Worker; checked against the book's pages on an agent in code and MCP in one picture.

### 6. Write an Agent Skill that Claude picks at the right time

Pass. Wrote `skills/interview-debrief/SKILL.md` (plus copies in `.claude/skills` and `.agents/skills`); Claude used it exactly once, for the interview-notes request, and not for the other two.

### 7. Build a golden set and price a model call

Pass. Five bank-line cases scored 5/5. One run with Claude Sonnet 5.6 (estimated 85 input tokens at $2/M and 30 output tokens at $10/M) cost about $0.00047.

I start at step 7.

## Reflection

- What I learned: I can direct Claude Code (or Codex) from a spec and tests, read a short TypeScript module, commit and tag in GitHub Desktop, deploy and remove a Worker that reads Neon, explain an agent loop and MCP server in my own words, write a skill Claude loads only when needed, and price one model call from its tokens.
- What was hard, and how I got past it: Test 4 was new to me, so I let the agent run the Cloudflare and Neon CLIs, checked the Worker returned the right answer, then deleted both resources. Test 5 took care, so I wrote each definition in my own words and checked it against the book's pages.
- What I will learn next on my own: Build the durable worker in step 18 and keep improving my prompts and tests.
