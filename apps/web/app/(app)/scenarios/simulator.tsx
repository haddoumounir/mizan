"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  type OverviewQuery,
  type ProfitChange,
  Scenario,
  type ScenarioChanges,
  scenarioScope,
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
import { formatPercent, formatSigned } from "@workspace/ui/lib/dashboardblocks/format";
import { useState } from "react";
import { ScenarioOutcome } from "@/components/scenario-outcome";
import { WriteDecisionButton } from "./write-decision-button";

const oneDecimal = { maximumFractionDigits: 1 };
const inPercent = (value: number) => `${formatSigned(value, String)}%`;

export function Simulator({
  sales,
  query,
  canSave,
}: {
  sales: ProfitChange;
  query: OverviewQuery;
  canSave: boolean;
}) {
  const [changes, setChanges] = useState<ScenarioChanges>({
    price: 3,
    cost: 0,
    discount: 0,
    sensitivity: 1.5,
  });
  const [typedName, setTypedName] = useState<string>();
  const [saved, setSaved] = useState<Pick<Scenario, "id" | "name">>();
  const { pending, error, submit } = useSubmit();
  const result = simulate(sales, changes);

  const parts = [
    changes.price && `Price ${inPercent(changes.price)}`,
    changes.cost && `Unit cost ${inPercent(changes.cost)}`,
    changes.discount && `Discount ${formatSigned(changes.discount, String)} points`,
  ].filter(Boolean);
  const scope = scenarioScope({ query });
  const suggestedName = [parts.join(", ") || "No change", ...(scope === "All sales" ? [] : [scope])]
    .join(": ")
    .slice(0, 100);

  const controls = [
    { key: "price", label: "Price", min: -20, max: 20, step: 0.5, shown: inPercent(changes.price) },
    {
      key: "cost",
      label: "Unit cost",
      min: -20,
      max: 20,
      step: 0.5,
      shown: inPercent(changes.cost),
    },
    {
      key: "discount",
      label: "Average discount",
      min: -Math.min(20, Math.ceil(sales.discount * 100)),
      max: 20,
      step: 0.5,
      shown: `${formatPercent(sales.discount, oneDecimal)} → ${formatPercent(result.discount, oneDecimal)}`,
    },
    {
      key: "sensitivity",
      label: "If customers pay 1% more, they buy",
      min: 0,
      max: 4,
      step: 0.1,
      shown: `${changes.sensitivity}% less`,
    },
  ] as const;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>What would you change?</CardTitle>
          <CardDescription>
            How customers react is your guess: Mizan cannot know it from past sales.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={onSubmit((form) =>
              submit(
                () =>
                  api("POST", "/scenarios", {
                    body: { name: form.get("name"), query, changes },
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
              {controls.map(({ key, label, min, max, step, shown }) => (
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
                    <FieldLabel htmlFor="name">Name</FieldLabel>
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
                    Save scenario
                  </SubmitButton>
                  <div role="status">
                    {saved && (
                      <Item variant="muted">
                        <ItemContent className="basis-full">
                          <ItemTitle>Scenario saved</ItemTitle>
                          <ItemDescription className="line-clamp-none">
                            Next, write a decision from “{saved.name}”, or save more to compare.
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
