import type { ProfitParts } from "@workspace/contracts";

/** Why profit can change, in the words of the app. */
export const causes: Record<keyof ProfitParts, { label: string; meaning: string }> = {
  price: { label: "Price", meaning: "Customers paid more or less per unit, discounts included." },
  cost: { label: "Unit cost", meaning: "Each unit cost you more or less to buy." },
  volume: { label: "Volume", meaning: "You sold more or fewer units in total." },
  mix: {
    label: "Mix",
    meaning: "Sales moved towards things that earn more, or less, per unit.",
  },
  new: { label: "New", meaning: "Sold now, but not in the days before." },
  dropped: { label: "Dropped", meaning: "Sold in the days before, but not now." },
};
