Done when: the venture/ skeleton (CLAUDE.md, AGENTS.md, docs/decision-log.md, founder-bio.md, evidence/.gitkeep) is complete; the founder bio has been graded to 9.5 across three Dr. Gilsdorf rounds; and the decision log records the venture choice and the three unknowns.

What I did
- Created venture/CLAUDE.md with the working name, the two-sentence description, the rules every session follows, and the "How you work with me" section (under 50 lines).
- Created venture/AGENTS.md (one line telling Codex to read venture/CLAUDE.md).
- Created venture/docs/decision-log.md with the required columns and two rows: the venture choice (2026-12-26) and the first target market/product with the three unknowns (2026-12-26).
- Created venture/evidence/.gitkeep.
- Wrote venture/founder-bio.md from the founder's brief plus the MetaLog case-studies page, and improved it in three Dr. Gilsdorf rounds.
- Interviewed the founder about the company (ten questions) and recorded the agreed summary and three unknowns in the decision log.

Dr. Gilsdorf grades (founder bio)
Round 1: Clear 8/10, Specific 8.5/10, Honest about what I haven't done yet 8/10.
  Evidence: two titles at the top with no "primary" label; no project count or vertical count; no "self-reported" note.
Round 2: Clear 9/10, Specific 9/10, Honest 9/10.
  Evidence: added a one-line summary and "What MetaLog does"; added 17+ projects / 3 verticals; added "Outcomes are self-reported".
Round 3 (final): Clear 9.5/10, Specific 9.5/10, Honest 9.5/10.
  Evidence: one-line summary, clear sections, primary role stated; metrics, technologies, counts and dates all present; a dedicated section names in-progress courses, states ASI is a study interest not a shipped product, and notes outcomes are self-reported.

What I would do differently
- Confirm the Panaversity credential name ("PCAO-F") before listing it, since I could not verify it.

Permissions (least access)
- Claude may, without asking: read files, edit files, run tests.
- Claude must ask before: deleting anything, installing anything, deploying.
- Claude may never: run git commit or git push.

Practice questions
- Score: 11/11.
- Missed domains: none.

Practice question answers
1. B — read the diff before committing; the agent's own summary can omit the important change.
2. D — an instruction is a request, not a permission; least access removes the permission itself.
3. A — one AGENTS.md read by Codex, imported by CLAUDE.md for Claude Code.
4. C, D — check figures against sources each round; an independent reviewer catches invented figures.
5. A — each partner on a branch with a reviewed pull request inside the fork.
6. B — the four-part brief: outcome, context, format, constraints.
7. C — tests and builds run alone; installs, deletes and deploys need approval; commits and pushes not allowed.
8. B — git-ignored local file, committed placeholder, host secret store in production.
9. C — improve, test, read the diff, then commit.
10. D — a different company's model in a fresh session shares the fewest blind spots.
11. A — fork, clone with GitHub Desktop, open in Claude Code (or Codex).


Reflection
- What I learned: I set up my founder workspace from scratch - fork, clone, least access, CLAUDE.md rules, a decision log, and a graded founder bio - and I learned that the AI co-founder plays three roles while every commit and every decision stays mine.
- What was hard: pushing past vague answers in the co-founder interview and turning a tagline into a real two-sentence description; I got past it by asking "what, for whom, and how do you know" until the answers named a real customer and a real gap.
- What I will learn next on my own: the production line processes of a manufacturer, so I can build an AI-native ERP that fits how the factory actually runs.
