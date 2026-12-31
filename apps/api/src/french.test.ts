import { metricChange, metricText, writerFor } from "@workspace/contracts";
import { expect, test } from "vitest";

const french = writerFor("fr", (text, values = {}) =>
  text.replace(/\{(\w+)\}/g, (gap, name: string) => String(values[name] ?? gap)),
);
/** The spaces French puts inside numbers are not the usual one. */
const plain = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, " ");

test("the same number is written the French way, and English stays as it was", () => {
  expect(plain(metricText("profit", -429_099.4, french))).toBe("−429 099 €");
  expect(metricText("profit", -429_099.4)).toBe("−€429,099");
  expect(plain(metricText("margin", 0.4321, french))).toBe("43,2 %");
  expect(plain(metricChange("margin", 0.45, 0.405, french))).toBe("+4,5 points");
  expect(metricChange("margin", 0.45, 0.405)).toBe("+4.5 points");
  expect(plain(metricChange("units", 90, 100, french))).toBe("−10 %");
});
