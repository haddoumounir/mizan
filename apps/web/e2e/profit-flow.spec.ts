import { expect, test } from "@playwright/test";
import { compareWithBefore } from "../lib/compare";
import { profitFlow } from "../lib/profit-flow";

// These functions read the visitor's language, and outside a page only a browser has one.
Object.assign(globalThis, { window: globalThis });

const totals = (profit: number) => ({ revenue: 1000, units: 10, profit });
const parts = { price: -30, cost: -20, volume: 15, mix: 0, new: 0, dropped: 0 };

test("the profit flow adds up", () => {
  const flow = profitFlow({ previous: totals(100), current: totals(65), parts });
  const sum = (side: "source" | "target", node: number) =>
    flow?.links.filter((link) => link[side] === node).reduce((all, { value }) => all + value, 0);
  expect(flow?.nodes.map(({ name }) => name)).toEqual([
    "Before",
    "Now",
    "Price",
    "Unit cost",
    "Volume",
  ]);
  expect(sum("source", 0)).toBe(100);
  expect(sum("target", 1)).toBe(65);

  // More was lost than there was: nothing sensible to draw.
  expect(profitFlow({ previous: totals(40), current: totals(5), parts })).toBeNull();
});

test("every measure is compared with 100 before", () => {
  const compare = (now: number, before: number) =>
    compareWithBefore({
      current: { revenue: 1200, units: 12, profit: now },
      previous: { revenue: 1000, units: 10, profit: before },
    }).map(({ label, index }) => [label, Math.round(index)]);
  expect(compare(240, 400)).toEqual([
    ["Profit per unit", 50],
    ["Units sold", 120],
    ["Price per unit", 100],
    ["Cost per unit", 133],
    ["Revenue", 120],
  ]);
  // Nothing can be a share of an earlier loss.
  expect(compare(240, -100).map(([label]) => label)).not.toContain("Profit per unit");
});
