import { breakEvenText, simulate } from "@workspace/contracts";
import { expect, test } from "vitest";

/** 1,000 units at 100 each, with a 55% margin. */
const sales = { current: { revenue: 100_000, profit: 55_000, units: 1000 }, discount: 0 };
const same = { price: 0, cost: 0, discount: 0, sensitivity: 1 };

test("nothing changes when nothing is changed", () => {
  const { cases, breakEven, discount } = simulate(sales, same);
  for (const { units, revenue, profit } of Object.values(cases)) {
    expect({ units, revenue, profit }).toEqual(sales.current);
  }
  expect(breakEven).toBe(0);
  expect(discount).toBe(0);
});

test("at a 55% margin, a 3% price rise pays off unless units fall by more than 5.2%", () => {
  const result = simulate(sales, { ...same, price: 3 });
  expect(result.breakEven).toBeCloseTo(-0.03 / 0.58, 10);
  expect(breakEvenText(result)).toBe("Profit grows unless units fall by more than 5.2%.");
});

test("selling exactly the break-even units leaves profit where it was", () => {
  for (const changes of [
    { ...same, price: 3 },
    { ...same, price: -10 },
    { ...same, cost: 8 },
    { price: 5, cost: 4, discount: 3, sensitivity: 2 },
  ]) {
    const { breakEven, cases } = simulate({ ...sales, discount: 0.1 }, changes);
    const { profit, units } = cases.middle;
    const units1 = sales.current.units * (1 + (breakEven ?? Number.NaN));
    expect((profit / units) * units1).toBeCloseTo(sales.current.profit, 6);
  }
});

test("customers buy less when they pay more, by the chosen sensitivity", () => {
  const { cases } = simulate(sales, { ...same, price: 10, sensitivity: 2 });
  expect(cases.low.units).toBeCloseTo(1000 / 1.1, 6);
  expect(cases.middle.units).toBeCloseTo(1000 / 1.1 ** 2, 6);
  expect(cases.high.units).toBeCloseTo(1000 / 1.1 ** 3, 6);
  expect(cases.middle.revenue).toBeCloseTo((1000 / 1.21) * 110, 6);
  expect(cases.middle.profit).toBeCloseTo((1000 / 1.21) * 65, 6);
});

test("a smaller discount is a higher price, and a discount cannot go below nothing", () => {
  const discounted = { ...sales, discount: 0.2 };
  // From 80 to 90 of every 100 of the full price.
  const smaller = simulate(discounted, { ...same, discount: -10, sensitivity: 0 });
  expect(smaller.discount).toBeCloseTo(0.1, 10);
  expect(smaller.cases.middle.revenue).toBeCloseTo(112_500, 6);
  const none = simulate(discounted, { ...same, discount: -50, sensitivity: 0 });
  expect(none.discount).toBe(0);
  expect(none.cases.middle.revenue).toBeCloseTo(125_000, 6);
});

test("a higher cost takes profit and does not change what customers do", () => {
  const result = simulate(sales, { ...same, cost: 10 });
  expect(result.cases.high).toMatchObject({ units: 1000, revenue: 100_000 });
  expect(result.cases.high.profit).toBeCloseTo(50_500, 6);
  expect(breakEvenText(result)).toBe("Units must grow by more than 8.9% for profit to grow.");
});

test("there is no break-even point when a unit earns nothing", () => {
  const giveaway = simulate(sales, { ...same, price: -50, cost: 50 });
  expect(giveaway.breakEven).toBeNull();
  expect(breakEvenText(giveaway)).toContain("no number of units");
  const loss = { current: { revenue: 100, profit: -20, units: 10 }, discount: 0 };
  const repaired = simulate(loss, { ...same, price: 50 });
  expect(repaired.breakEven).toBeNull();
  expect(breakEvenText(repaired)).toContain("earn nothing per unit today");
});

test("closing a store pays off as long as few enough of its sales are lost", () => {
  const { profit, units } = sales.current;
  const costs = profit / 4;
  const result = simulate(sales, { ...same, closing: { costs, lost: 20 } });
  expect(result.breakEven).toBeCloseTo(-0.25, 10);
  expect(result.cases.middle.units).toBeCloseTo(units * 0.8, 10);
  expect(result.cases.middle.profit).toBeCloseTo(profit * 0.8 + costs, 10);
  // Losing exactly the break-even share leaves everything as it was.
  const even = simulate(sales, { ...same, closing: { costs, lost: 25 } });
  expect(even.cases.middle.profit).toBeCloseTo(profit, 10);
  expect(breakEvenText(result)).toBe(
    "Closing pays off unless more than 25% of its sales are lost.",
  );

  const everything = simulate(sales, { ...same, closing: { costs: profit * 2, lost: 100 } });
  expect(everything.cases.high.units).toBe(0);
  expect(breakEvenText(everything)).toContain("even if every one");
});
