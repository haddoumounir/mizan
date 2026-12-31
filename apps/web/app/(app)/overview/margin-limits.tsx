"use client";

import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { type FilterChoices, isBelowLimit, type MarginCheck } from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item";
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import { formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t } from "@workspace/ui/lib/language";

const oneDecimal = { maximumFractionDigits: 1 };

export function MarginLimits({
  limits,
  categories,
}: {
  limits: MarginCheck[];
  categories: FilterChoices["categories"];
}) {
  const { pending, error, submit } = useSubmit();
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        {t("Set a limit")}
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{t("Margin limits")}</SheetTitle>
          <SheetDescription>
            {t(
              "The overview warns everyone when the margin of the last 30 days falls below a limit.",
            )}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 overflow-y-auto px-6 pb-6">
          <form
            onSubmit={onSubmit((form) =>
              submit(() =>
                api("POST", "/margin-limits", {
                  body: {
                    category: form.get("category") || null,
                    lowest: Number(form.get("lowest")) / 100,
                  },
                }),
              ),
            )}
          >
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="limit-category">{t("For")}</FieldLabel>
                <NativeSelect id="limit-category" name="category" className="w-full">
                  <NativeSelectOption value="">{t("All sales")}</NativeSelectOption>
                  {categories.map(({ name }) => (
                    <NativeSelectOption key={name} value={name}>
                      {name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="lowest">{t("Lowest margin, in %")}</FieldLabel>
                <Input
                  id="lowest"
                  name="lowest"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step={0.1}
                  required
                />
              </Field>
              <FieldError>{error}</FieldError>
              <SubmitButton pending={pending}>{t("Save limit")}</SubmitButton>
            </FieldGroup>
          </form>
          {limits.length > 0 && (
            <ItemGroup aria-label={t("Your limits")}>
              {limits.map((limit) => (
                <Item key={limit.category} variant="muted" role="listitem">
                  <ItemContent>
                    <ItemTitle>
                      {limit.category ?? t("All sales")}: {formatPercent(limit.lowest, oneDecimal)}
                    </ItemTitle>
                    <ItemDescription>
                      {limit.margin === null
                        ? t("Nothing sold in the last 30 days")
                        : t(
                            isBelowLimit(limit) ? "Now {margin}, below the limit" : "Now {margin}",
                            { margin: formatPercent(limit.margin, oneDecimal) },
                          )}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      aria-label={t("Remove the limit for {value}", {
                        value: limit.category ?? "all sales",
                      })}
                      onClick={() =>
                        submit(() =>
                          api("POST", "/margin-limits/remove", {
                            body: { category: limit.category },
                          }),
                        )
                      }
                    >
                      {t("Remove")}
                    </Button>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
