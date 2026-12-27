// Why this file exists: the tool and its data. The model cannot see this list,
// so it must ask for it. All data here is made up.

export const STOCK_ITEMS = [
  { code: "RAW-OAK-18", name: "Oak board 18 mm", unit: "sheet", category: "Raw material" },
  { code: "RAW-MDF-12", name: "MDF board 12 mm", unit: "sheet", category: "Raw material" },
  { code: "RAW-GLUE-500", name: "Wood glue PVA 500 ml", unit: "bottle", category: "Consumable" },
  { code: "RAW-SCREW-40", name: "Wood screw 4 x 40 mm", unit: "box of 200", category: "Consumable" },
  { code: "FIN-VARN-01", name: "Clear matt varnish 1 L", unit: "tin", category: "Finishing" },
  { code: "PKG-CARTON-L", name: "Shipping carton, large", unit: "piece", category: "Packaging" },
] as const;

export interface LookupStockInput {
  search: string;
}

// This description and input schema go to the model. It is the model's contract
// for calling the tool, so it stays short and clear.
export const lookupStockItemsTool = {
  name: "lookupStockItems",
  description:
    "Search the manufacturer's stock list by a word or phrase in the item name, code or category. Returns the matching items with code, name, unit and category.",
  input_schema: {
    type: "object",
    properties: {
      search: {
        type: "string",
        description:
          "A word or phrase from the supplier invoice line, such as 'oak board' or 'glue'.",
      },
    },
    required: ["search"],
  },
};

// Runs when the model asks for the tool. Its return text goes back to the model.
export function lookupStockItems(input: LookupStockInput): string {
  const needle = String(input.search ?? "").trim().toLowerCase();
  const matches = STOCK_ITEMS.filter(
    (item) =>
      item.name.toLowerCase().includes(needle) ||
      item.code.toLowerCase().includes(needle) ||
      item.category.toLowerCase().includes(needle),
  );
  return JSON.stringify({ search: input.search, matches });
}
