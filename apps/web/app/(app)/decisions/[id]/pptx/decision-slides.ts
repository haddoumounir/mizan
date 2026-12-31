import type { Decision } from "@workspace/contracts";
import { formatDateRange, formatDay } from "@workspace/ui/lib/dashboardblocks/format";
import { currentLanguage, t, tl } from "@workspace/ui/lib/language";
import PptxGenJS from "pptxgenjs";
import { statusNames } from "@/lib/decisions";
import { decisionFacts, scenarioScope } from "@/lib/words";

const ink = "111111";
const grey = "666666";
const line = "DDDDDD";
const accent = "2563EB";
const left = 0.6;
const width = 12.13;

/** Slides for a meeting. Real text, tables and a chart, so people can change them in PowerPoint. */
export async function decisionSlides(decision: Decision, company: string) {
  const { title, status, recommendation, assumptions, scenario, history } = decision;
  const facts = decisionFacts(scenario);
  const { from, to, current } = scenario.baseline;
  const period = formatDateRange({ start: new Date(from), end: new Date(to) }, { year: true });
  const answer =
    status === "approved" || status === "rejected"
      ? history.filter(({ action }) => action === status).at(-1)
      : undefined;

  const deck = new PptxGenJS();
  deck.layout = "LAYOUT_WIDE";
  deck.title = title;
  deck.author = company;
  deck.company = company;
  deck.theme = { headFontFace: "Arial", bodyFontFace: "Arial" };

  const slide = (heading: string) => {
    const page = deck.addSlide();
    page.addText(heading, {
      ...{ x: left, y: 0.4, w: width, h: 1.1 },
      ...{ fontSize: 26, bold: true, color: ink, valign: "top", margin: 0, fit: "shrink" },
    });
    page.addText(`${company}. ${scenarioScope(scenario)}, ${period}`, {
      ...{ x: left, y: 6.95, w: width, h: 0.3, fontSize: 10, color: grey, margin: 0 },
    });
    return page;
  };
  type Slide = ReturnType<typeof slide>;
  const text = (page: Slide, heading: string, body: string, x: number, y: number, w: number) =>
    page.addText(
      [
        { text: heading, options: { bold: true, fontSize: 14, breakLine: true } },
        { text: body || t("Nothing written yet."), options: { fontSize: 14 } },
      ],
      { x, y, w, h: 6.8 - y, color: ink, valign: "top", margin: 0, fit: "shrink" },
    );
  const table = (page: Slide, rows: string[][], x: number, y: number, w: number, first: number) =>
    page.addTable(
      rows.map((cells, row) =>
        cells.map((cell, column) => ({
          text: cell,
          options: {
            align: column ? "right" : "left",
            color: row ? ink : grey,
            bold: row > 0 && column === 1,
          },
        })),
      ),
      {
        ...{ x, y, w, fontSize: 12, margin: [0.06, 0.05, 0.06, 0.05] },
        colW: (rows[0] ?? []).map((_, column, { length }) =>
          column ? (w - first) / (length - 1) : first,
        ),
        border: { type: "solid", pt: 0.5, color: line },
      },
    );

  // The title says the decision, because many people read nothing else.
  const cover = slide(title);
  cover.addText(facts.breakEven, {
    ...{ x: left, y: 1.7, w: width, h: 0.8, fontSize: 16, bold: true, color: ink },
    ...{ fill: { color: "F3F3F3" }, margin: 0.15, valign: "middle" },
  });
  text(cover, t("Recommendation"), recommendation, left, 2.9, 7.6);
  table(cover, [[t("What is tested"), ""], ...facts.tested.map(pair)], 8.6, 2.9, 4.13, 1.6);
  cover.addText(
    answer
      ? t("{status} by {userName} on {day}", {
          status: tl(statusNames[status]),
          userName: answer.userName,
          day: formatDay(answer.at),
        })
      : tl(statusNames[status]),
    { x: left, y: 6.55, w: width, h: 0.3, fontSize: 12, color: grey, margin: 0 },
  );

  const outcome = slide(t("{profit} today, and if we do this", { profit: facts.profitLabel }));
  outcome.addChart(
    "bar",
    [
      {
        name: facts.profitLabel,
        labels: [t("Today"), ...facts.cases.map(({ label }) => label)],
        values: [
          current.profit,
          ...facts.cases.map(({ name }) => scenario.result.cases[name].profit),
        ].map(Math.round),
      },
    ],
    {
      ...{ x: left, y: 1.3, w: width, h: 3.2, chartColors: [accent], barGapWidthPct: 80 },
      ...{
        showValue: true,
        dataLabelFormatCode: currentLanguage() === "fr" ? '#,##0 "€"' : "€#,##0",
        dataLabelFontSize: 12,
      },
      // Bars start at zero, or a small gain would look like a large one.
      ...{ valAxisHidden: true, valAxisMinVal: Math.min(0, current.profit) },
      ...{ valGridLine: { style: "none" }, catAxisLabelFontSize: 12 },
      altText: t("{profit} today and in each case", { profit: facts.profitLabel }),
    },
  );
  table(
    outcome,
    [
      ["", t("Change"), facts.profitLabel, t("Units"), t("Revenue")],
      ...facts.cases.map(({ label, gain, profit, units, revenue }) => [
        ...[label, gain, profit, units, revenue],
      ]),
    ],
    ...([left, 4.8, width, 3] as const),
  );

  const reasons = slide(t("Why now, and what could go wrong"));
  const half = (width - 0.6) / 2;
  table(
    reasons,
    [[t("Sales now, and since the period before"), ""], ...facts.now.map(pair)],
    left,
    1.4,
    half,
    1.8,
  );
  if (facts.causes.length) {
    const rows = [[t("What moved gross profit"), t("Change")], ...facts.causes.map(pair)];
    table(reasons, rows, left + half + 0.6, 1.4, half, 3.2);
  }
  text(reasons, t("Risks and assumptions"), assumptions, left, 4.4, width);

  return (await deck.write({ outputType: "nodebuffer" })) as Buffer;
}

const pair = ({ label, value }: { label: string; value: string }) => [label, value];
