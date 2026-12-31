"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  firstTest,
  type OverviewQuery,
  type ProfitChange,
  Scenario,
  type ScenarioChanges,
  simulate,
} from "@workspace/contracts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item";
import { Slider } from "@workspace/ui/components/slider";
import { ToggleGroup, ToggleGroupItem } from "@workspace/ui/components/toggle-group";
import {
  formatNumber,
  formatPercent,
  formatSigned,
} from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";
import { useState } from "react";
import { ScenarioOutcome } from "@/components/scenario-outcome";
import { scenarioScope } from "@/lib/words";
import { WriteDecisionButton } from "./write-decision-button";

const oneDecimal = { maximumFractionDigits: 1 };
const inPercent = (value: number) =>
  formatSigned(value / 100, (share) => formatPercent(share, oneDecimal));

export function Simulator({
  sales,
  query,
  canSave,
}: {
  sales: ProfitChange;
  query: OverviewQuery;
  canSave: boolean;
}) {
  const [changes, setChanges] = useState<ScenarioChanges>(firstTest);
  const [typedName, setTypedName] = useState<string>();
  const [saved, setSaved] = useState<Pick<Scenario, "id" | "name">>();
  const { pending, error, submit } = useSubmit();
  const [closing, setClosing] = useState<ScenarioChanges["closing"]>();
  const [lastClosing, setLastClosing] = useState({ costs: 0, lost: 50 });
  // Other filters lead to other sales, in which there may be no store to close.
  const plan: ScenarioChanges =
    closing && query.store ? { price: 0, cost: 0, discount: 0, sensitivity: 0, closing } : changes;
  const result = simulate(sales, plan);

  const parts = plan.closing
    ? [plan.closing.costs > 0 && t("Close the store")].filter(Boolean)
    : [
        changes.price && t("Price {price}", { price: inPercent(changes.price) }),
        changes.cost && t("Unit cost {cost}", { cost: inPercent(changes.cost) }),
        changes.discount &&
          t("Discount {discount} points", {
            discount: formatSigned(changes.discount, formatNumber),
          }),
      ].filter(Boolean);
  const scope = scenarioScope({ query });
  const suggestedName = [
    parts.join(", ") || t("No change"),
    ...(scope === t("All sales") ? [] : [scope]),
  ]
    .join(": ")
    .slice(0, 100);

  function changeClosing(part: Partial<typeof lastClosing>) {
    const next = { ...lastClosing, ...part };
    setLastClosing(next);
    setClosing(next);
  }

  const controls = [
    {
      key: "price",
      label: t("Price"),
      min: -20,
      max: 20,
      step: 0.5,
      shown: inPercent(changes.price),
    },
    {
      key: "cost",
      label: t("Unit cost"),
      min: -20,
      max: 20,
      step: 0.5,
      shown: inPercent(changes.cost),
    },
    {
      key: "discount",
      label: t("Average discount"),
      min: -Math.min(20, Math.ceil(sales.discount * 100)),
      max: 20,
      step: 0.5,
      shown: `${formatPercent(sales.discount, oneDecimal)} → ${formatPercent(result.discount, oneDecimal)}`,
    },
    {
      key: "sensitivity",
      label: t("If customers pay 1% more, they buy"),
      min: 0,
      max: 4,
      step: 0.1,
      shown: t("{share} less", { share: formatPercent(changes.sensitivity / 100, oneDecimal) }),
    },
  ] as const;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>{t("What would you change?")}</CardTitle>
          <CardDescription>
            {query.store
              ? t("How customers react is your guess: Mizan cannot know it from past sales.")
              : t(
                  "How customers react is your guess. Choose a store above to see what closing it would do.",
                )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={onSubmit((form) =>
              submit(
                () =>
                  api("POST", "/scenarios", {
                    body: { name: form.get("name"), query, changes: plan },
                    answer: Scenario.pick({ id: true, name: true }),
                  }),
                ({ data }) => {
                  setTypedName(undefined);
                  setSaved(data);
                },
              ),
            )}
          >
            <FieldGroup>
              {query.store && (
                <ToggleGroup
                  aria-label={t("What to try")}
                  variant="outline"
                  size="sm"
                  value={[plan.closing ? "close" : "change"]}
                  onValueChange={([choice]) =>
                    choice && setClosing(choice === "close" ? lastClosing : undefined)
                  }
                >
                  <ToggleGroupItem value="change">{t("Change prices")}</ToggleGroupItem>
                  <ToggleGroupItem value="close">{t("Close the store")}</ToggleGroupItem>
                </ToggleGroup>
              )}
              {plan.closing && (
                <>
                  <Field>
                    <FieldLabel htmlFor="costs">
                      {t("What it costs to run in this period, in €")}
                    </FieldLabel>
                    <Input
                      id="costs"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={1_000_000_000}
                      step="any"
                      value={plan.closing.costs || ""}
                      placeholder="0"
                      onChange={({ target }) =>
                        changeClosing({ costs: Math.max(0, target.valueAsNumber || 0) })
                      }
                    />
                    <FieldDescription>
                      {t("Rent, salaries and energy. Sales files do not have these costs.")}
                    </FieldDescription>
                  </Field>
                  <Field>
                    <div className="flex items-baseline justify-between gap-3">
                      <FieldTitle id="lost-label">
                        {t("Sales lost, not moved to other stores")}
                      </FieldTitle>
                      <output className="text-sm font-medium whitespace-nowrap tabular-nums">
                        {formatPercent(plan.closing.lost / 100)}
                      </output>
                    </div>
                    <Slider
                      aria-labelledby="lost-label"
                      min={0}
                      max={100}
                      step={5}
                      value={[plan.closing.lost]}
                      onValueChange={(value) =>
                        changeClosing({ lost: Number(Array.isArray(value) ? value[0] : value) })
                      }
                    />
                  </Field>
                </>
              )}
              {!plan.closing &&
                controls.map(({ key, label, min, max, step, shown }) => (
                  <Field key={key}>
                    <div className="flex items-baseline justify-between gap-3">
                      <FieldTitle id={`${key}-label`}>{label}</FieldTitle>
                      <output className="text-sm font-medium whitespace-nowrap tabular-nums">
                        {shown}
                      </output>
                    </div>
                    <Slider
                      aria-labelledby={`${key}-label`}
                      min={min}
                      max={max}
                      step={step}
                      value={[changes[key]]}
                      onValueChange={(value) =>
                        setChanges({ ...changes, [key]: Array.isArray(value) ? value[0] : value })
                      }
                    />
                  </Field>
                ))}
              {canSave && (
                <>
                  <Field>
                    <FieldLabel htmlFor="name">{t("Name")}</FieldLabel>
                    <Input
                      id="name"
                      name="name"
                      maxLength={100}
                      required
                      value={typedName ?? suggestedName}
                      onChange={(event) => setTypedName(event.target.value)}
                    />
                  </Field>
                  <FieldError>{error}</FieldError>
                  <SubmitButton pending={pending} disabled={pending || !parts.length}>
                    {t("Save scenario")}
                  </SubmitButton>
                  <div role="status">
                    {saved && (
                      <Item variant="muted">
                        <ItemContent className="basis-full">
                          <ItemTitle>{t("Scenario saved")}</ItemTitle>
                          <ItemDescription className="line-clamp-none">
                            {t("Next, write a decision from “{name}”, or save more to compare.", {
                              name: saved.name,
                            })}
                          </ItemDescription>
                        </ItemContent>
                        <ItemActions className="flex-wrap">
                          <WriteDecisionButton key={saved.id} scenarioId={saved.id} />
                        </ItemActions>
                      </Item>
                    )}
                  </div>
                </>
              )}
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      <ScenarioOutcome baseline={sales} result={result} />
    </div>
  );
}
