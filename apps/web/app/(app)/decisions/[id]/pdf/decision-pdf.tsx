import path from "node:path";
import { Document, Font, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Decision } from "@workspace/contracts";
import { formatDateRange, formatDay } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { statusNames } from "@/lib/decisions";
import { decisionFacts, scenarioScope } from "@/lib/words";

// The fonts built into PDF readers have no minus sign, no Polish and no Arabic.
const font = (file: string) => path.join(process.cwd(), "assets/fonts", file);
for (const family of ["Geist", "NotoSansArabic"]) {
  Font.register({
    family,
    fonts: [
      { src: font(`${family}-Regular.ttf`), fontWeight: 400 },
      { src: font(`${family}-SemiBold.ttf`), fontWeight: 600 },
    ],
  });
}
// Whole words only: names of products and people are not to be cut.
Font.registerHyphenationCallback((word) => [word]);

const grey = "#666666";
const styles = StyleSheet.create({
  page: {
    padding: 40,
    gap: 14,
    fontFamily: ["Geist", "NotoSansArabic"],
    fontSize: 9.5,
    lineHeight: 1.45,
    color: "#111111",
  },
  bold: { fontWeight: 600 },
  grey: { color: grey },
  title: { fontSize: 18, fontWeight: 600, lineHeight: 1.25 },
  spread: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  section: { gap: 4 },
  heading: { fontSize: 11, fontWeight: 600 },
  columns: { flexDirection: "row", gap: 24 },
  column: { flex: 1, gap: 4 },
  row: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 3,
    borderTopWidth: 0.5,
    borderTopColor: "#dddddd",
  },
  cell: { flex: 1, textAlign: "right" },
  label: { flex: 1.1 },
  callout: { padding: 8, borderRadius: 4, backgroundColor: "#f3f3f3", fontWeight: 600 },
  footer: { marginTop: "auto", paddingTop: 8, borderTopWidth: 0.5, borderTopColor: "#dddddd" },
});

function Facts({ title, facts }: { title: string; facts: { label: string; value: string }[] }) {
  return (
    <View style={styles.column}>
      <Text style={styles.heading}>{title}</Text>
      <View>
        {facts.map(({ label, value }) => (
          <View key={label} style={styles.row}>
            <Text style={styles.grey}>{label}</Text>
            <Text style={styles.cell}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** One page to send to someone who does not use Mizan: the decision, its numbers and who said yes. */
export function DecisionPdf({ decision, company }: { decision: Decision; company: string }) {
  const { title, status, recommendation, assumptions, scenario, history } = decision;
  const facts = decisionFacts(scenario);
  const { from, to } = scenario.baseline;
  const period = formatDateRange({ start: new Date(from), end: new Date(to) }, { year: true });
  const answer =
    status === "approved" || status === "rejected"
      ? history.filter(({ action }) => action === status).at(-1)
      : undefined;
  const cases = [
    {
      label: "",
      profit: facts.profitLabel,
      gain: t("Change"),
      units: t("Units"),
      revenue: t("Revenue"),
    },
    ...facts.cases,
  ];

  return (
    <Document title={title} author={company} creator="Mizan">
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <View style={styles.spread}>
            <Text style={styles.grey}>{company}</Text>
            <Text style={styles.bold}>{tl(statusNames[status])}</Text>
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.grey}>
            {scenarioScope(scenario)}, {period}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>{t("Recommendation")}</Text>
          <Text>{recommendation || t("Nothing written yet.")}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>{t("What it would do")}</Text>
          <Text style={styles.callout}>{facts.breakEven}</Text>
          <View>
            {cases.map(({ label, profit, gain, units, revenue }, index) => (
              <View key={label} style={index ? styles.row : [styles.row, styles.grey]}>
                <Text style={styles.label}>{label}</Text>
                <Text style={[styles.cell, styles.bold]}>{gain}</Text>
                <Text style={styles.cell}>{profit}</Text>
                <Text style={styles.cell}>{units}</Text>
                <Text style={styles.cell}>{revenue}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.columns}>
          <Facts title={t("What is tested")} facts={facts.tested} />
          <Facts title={t("Why now")} facts={facts.now} />
          {facts.causes.length > 0 && (
            <Facts title={t("What moved gross profit")} facts={facts.causes} />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>{t("Risks and assumptions")}</Text>
          <Text>{assumptions || t("Nothing written yet.")}</Text>
        </View>

        <View style={[styles.section, styles.footer]}>
          {answer && (
            <Text>
              <Text style={styles.bold}>
                {t("{status} by {userName} on {day}", {
                  status: tl(statusNames[status]),
                  userName: answer.userName,
                  day: formatDay(answer.at),
                })}
              </Text>
              {answer.comment ? `: ${answer.comment}` : ""}
            </Text>
          )}
          <Text style={styles.grey}>
            {t(
              "“Why now” compares with the same number of days before. How customers react is an assumption, not a measurement. The numbers are those of {createdAt}, when the scenario was saved.",
              { createdAt: formatDay(scenario.createdAt) },
            )}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
