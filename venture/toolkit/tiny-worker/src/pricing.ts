// Why this file exists: every model call costs money, so the loop needs one
// place that turns token counts into dollars.

export interface Usage {
  input_tokens: number;
  output_tokens: number;
}

export interface Price {
  inputPerMillion: number;
  outputPerMillion: number;
}

// US dollars per million tokens (Claude pricing page, December 2026).
export const PRICES: Record<string, Price> = {
  "claude-sonnet-5-6": { inputPerMillion: 2, outputPerMillion: 10 },
  "claude-opus-5-6": { inputPerMillion: 4, outputPerMillion: 20 },
};

export function priceFor(model: string): Price {
  // OpenRouter free models report a price of zero. Their limit is a daily
  // request limit, not dollars, so the turn cap does the stopping.
  if (model.endsWith(":free")) {
    return { inputPerMillion: 0, outputPerMillion: 0 };
  }
  const price = PRICES[model];
  if (!price) {
    throw new Error(`No price for model "${model}". Add it to PRICES before running.`);
  }
  return price;
}

export function costUsd(model: string, usage: Usage): number {
  const price = priceFor(model);
  return (
    (usage.input_tokens * price.inputPerMillion +
      usage.output_tokens * price.outputPerMillion) /
    1_000_000
  );
}
