import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  Forecast,
  type ForecastMetric,
  type ForecastQuery,
  type ForecastReply,
} from "@workspace/contracts";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { CompanyData } from "./company-data.js";
import { chosenSales, joinInBulk, profit, revenue, units } from "./metrics.js";

const horizon = 13;
const fewestWeeks = 26;
/** Four years. Older weeks do not help any of the methods. */
const mostWeeks = 208;
const day = 86_400_000;
const amounts: Record<ForecastMetric, typeof revenue> = { profit, revenue, units };

const numbers = z.array(z.number()).length(horizon);
/** What the Python service answers. */
const Answer = z
  .object({
    ...Forecast.pick({ method: true, baseline: true, error: true, coverage: true }).shape,
    values: numbers,
    low: numbers,
    high: numbers,
    baseline_error: z.number().nullable(),
    tested_weeks: z.int(),
  })
  .strict();
type Answer = z.infer<typeof Answer>;

export const FORECASTER = Symbol("FORECASTER");
/** Only weekly totals leave this server: no names, and nothing that says whose they are. */
export type Forecaster = (values: number[], horizon: number) => Promise<unknown>;

export function forecasterAt(url: string, secret: string | undefined): Forecaster {
  return async (values, horizon) => {
    const response = await fetch(new URL("/forecast", url), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(secret && { authorization: `Bearer ${secret}` }),
      },
      body: JSON.stringify({ values, horizon }),
      // Long enough for a service that has to wake up first.
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`The forecast service answered ${response.status}`);
    return response.json();
  };
}

@Injectable()
export class Forecasts {
  constructor(
    private readonly companyData: CompanyData,
    @Inject(FORECASTER) private readonly forecaster: Forecaster | undefined,
  ) {}

  get canForecast() {
    return this.forecaster !== undefined;
  }

  async forecast(organizationId: string, query: ForecastQuery): Promise<ForecastReply> {
    if (!this.forecaster) return { status: "off" };
    const { last, values } = await this.weeks(organizationId, query);
    if (!last || values.length < fewestWeeks) return { status: "short" };

    let answer: Answer;
    try {
      answer = Answer.parse(await this.forecaster(values, horizon));
    } catch (error) {
      new Logger("Forecasts").error(error);
      return { status: "down" };
    }
    /** 0 is the last week with sales, 1 the week after it. */
    const week = (number: number) => {
      const to = Date.parse(last) + number * 7 * day;
      const date = (time: number) => new Date(time).toISOString().slice(0, 10);
      return { from: date(to - 6 * day), to: date(to) };
    };
    return {
      status: "ready",
      forecast: {
        past: values.map((value, index) => ({ ...week(index + 1 - values.length), value })),
        next: answer.values.map((value, index) => ({
          ...week(index + 1),
          value,
          low: answer.low[index] ?? value,
          high: answer.high[index] ?? value,
        })),
        method: answer.method,
        baseline: answer.baseline,
        error: answer.error,
        baselineError: answer.baseline_error,
        coverage: answer.coverage,
        testedWeeks: answer.tested_weeks,
      },
    };
  }

  /** One total for each whole week, oldest first. A week without sales is 0, not missing. */
  private weeks(organizationId: string, { metric, ...filters }: ForecastQuery) {
    return this.companyData.run(organizationId, async (tx) => {
      await joinInBulk(tx);
      const chosen = sql.join([sql`true`, ...chosenSales(filters)], sql` and `);
      const { rows } = await tx.execute<{
        last: string;
        ago: number;
        oldest: number;
        value: number;
      }>(
        sql`select last::text, (last - s.date) / 7 as ago, max(last - s.date) as oldest,
            sum(${amounts[metric]})::float8 as value
          from sale s, (select max(date) as last from sale) days
          where ${chosen} group by last, ago`,
      );
      // The first days of a history rarely fill a whole week.
      const count = Math.floor((Math.max(-1, ...rows.map(({ oldest }) => oldest)) + 1) / 7);
      const totals = new Map(rows.map(({ ago, value }) => [ago, value]));
      const values = Array.from(
        { length: Math.min(count, mostWeeks) },
        (_, ago) => totals.get(ago) ?? 0,
      );
      return { last: rows[0]?.last, values: values.reverse() };
    });
  }
}
