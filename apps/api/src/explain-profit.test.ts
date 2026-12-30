import type { ProfitParts, Totals } from "@workspace/contracts";
import { expect, test } from "vitest";
import { explainProfit, type Group } from "./explain-profit.js";

const sold = (units: number, price: number, cost: number): Totals => ({
  units,
  revenue: units * price,
  profit: units * (price - cost),
});
const nothing = sold(0, 0, 0);
const group = (key: string, previous: Totals, current: Totals): Group => ({
  key,
  name: key,
  previous,
  current,
});
const sum = (parts: ProfitParts) => Object.values(parts).reduce((a, b) => a + b, 0);

test("each cause is named, with numbers worked out by hand", () => {
  const { parts, groups } = explainProfit([
    // 10 at 100 becomes 20 at 90, and the cost goes from 60 to 65.
    group("Boots", sold(10, 100, 60), sold(20, 90, 65)),
    group("Shirts", sold(10, 50, 30), sold(10, 50, 30)),
    group("Hats", nothing, sold(5, 20, 8)),
    group("Socks", sold(7, 10, 4), nothing),
  ]);
  // Units went from 20 to 30, so everything would have grown by half: (1.5 − 1) × (400 + 200).
  // Boots then sold 5 more than that at 40 profit each, and shirts 5 fewer at 20 each.
  expect(parts).toEqual({
    price: -200,
    cost: -100,
    volume: 300,
    mix: 100,
    new: 60,
    dropped: -42,
  });
  expect(groups.map(({ key }) => key)).toEqual(["Boots", "Hats", "Socks", "Shirts"]);
});

/** Repeatable, so that a failure can be looked into. */
function randomNumbers(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

test("the parts add up to the change on 5000 random companies", () => {
  const random = randomNumbers(7);
  for (let company = 0; company < 5000; company++) {
    const side = () =>
      // Sometimes not sold at all, sometimes more returned than sold, sometimes sold at a loss.
      random() < 0.15
        ? nothing
        : sold(Math.round(random() * 1000) - 50, random() * 500, random() * 400);
    const input = Array.from({ length: 1 + Math.floor(random() * 80) }, (_, index) =>
      group(String(index), side(), side()),
    );
    const { parts, groups } = explainProfit(input);

    const profit = (when: "previous" | "current") =>
      input.reduce((total, row) => total + row[when].profit, 0);
    const change = profit("current") - profit("previous");
    expect(Math.abs(sum(parts) - change), `company ${company}`).toBeLessThan(0.001);
    // Each row of the table adds up by itself, and the rows together make the same total.
    for (const row of groups) {
      expect(Math.abs(sum(row.parts) - (row.current - row.previous))).toBeLessThan(0.001);
    }
    const rows = groups.reduce((total, row) => total + sum(row.parts), 0);
    expect(Math.abs(rows - change)).toBeLessThan(0.001);
    expect(groups.length).toBeLessThanOrEqual(51);
  }
});

test("a cost that stayed the same is exactly zero, whatever the rounding", () => {
  const { parts } = explainProfit([group("Boots", sold(7, 0.3, 0.1), sold(3, 0.7, 0.1))]);
  expect(parts.cost).toBe(0);
});

test("a company with nothing to compare does not divide by zero", () => {
  expect(sum(explainProfit([]).parts)).toBe(0);
  const { parts } = explainProfit([group("Refunds", sold(-2, 10, 4), nothing)]);
  expect(parts).toMatchObject({ dropped: 12, price: 0, volume: 0, mix: 0 });
});
