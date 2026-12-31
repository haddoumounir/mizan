import * as contracts from "@workspace/contracts";
import { currentLanguage, tl } from "@workspace/ui/lib/language";

/** The shared texts and numbers, in the language of the person who reads them. */
const writer = () => contracts.writerFor(currentLanguage(), tl);
type First<F extends (...values: never[]) => unknown> = Parameters<F>[0];

export const metricText = (metric: contracts.Metric, value: number | null) =>
  contracts.metricText(metric, value, writer());
export const metricChange = (
  metric: contracts.Metric,
  value: number | null,
  before: number | null,
) => contracts.metricChange(metric, value, before, writer());
export const metricTitle = (query: contracts.MetricQuery) => contracts.metricTitle(query, writer());
export const scenarioScope = (scenario: First<typeof contracts.scenarioScope>) =>
  contracts.scenarioScope(scenario, writer());
export const profitLabel = (result: contracts.ScenarioResult) =>
  contracts.profitLabel(result, writer());
export const breakEvenText = (result: contracts.ScenarioResult) =>
  contracts.breakEvenText(result, writer());
export const outcomeText = (outcome: contracts.DecisionOutcome) =>
  contracts.outcomeText(outcome, writer());
export const decisionFacts = (scenario: contracts.Scenario) =>
  contracts.decisionFacts(scenario, writer());
export const parseSalesRow = (raw: contracts.RawSalesRow, format: contracts.SalesFormat) =>
  contracts.parseSalesRow(raw, format, writer());
