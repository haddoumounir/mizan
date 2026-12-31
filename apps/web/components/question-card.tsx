import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { t } from "@workspace/ui/lib/language";
import { cn } from "@workspace/ui/lib/utils";
import type { ReactNode } from "react";

/** A chart, under the question it is there to answer. */
export function QuestionCard({
  title,
  question,
  action,
  className,
  children,
}: {
  title: string;
  question: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{question}</CardDescription>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="@container flex flex-1 flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

/** Takes the place of a chart that needs an earlier period to compare with. */
export const NothingBefore = () => (
  <p className="text-sm text-muted-foreground">
    {t("There are no sales from the period before yet, so there is nothing to compare with.")}
  </p>
);
