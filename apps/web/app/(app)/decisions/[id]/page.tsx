import { Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { PageHeader } from "@workspace/app/components/page-header";
import { decisionFacts, scenarioScope } from "@workspace/contracts";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { buttonVariants } from "@workspace/ui/components/button";
import {
  Property,
  PropertyList,
  RecordLayout,
  RecordSection,
} from "@workspace/ui/components/dashboardblocks/record-detail";
import { formatDateRange } from "@workspace/ui/lib/dashboardblocks/format";
import type { Metadata } from "next";
import Link from "next/link";
import { ScenarioOutcome } from "@/components/scenario-outcome";
import { getDecision, requireCompany } from "@/lib/session";
import { DecisionAnswerForm } from "./decision-answer-form";
import { DecisionEditor } from "./decision-editor";
import { DecisionHistory } from "./decision-history";
import { DecisionStages } from "./decision-stages";

export const metadata: Metadata = { title: "Decision" };

export default async function DecisionPage({ params }: PageProps<"/decisions/[id]">) {
  const { can } = await requireCompany();
  const decision = await getDecision((await params).id);
  const { id, title, status, version, recommendation, assumptions, scenario } = decision;
  const { baseline } = scenario;
  const facts = decisionFacts(scenario);
  const canEdit =
    can({ decision: ["write"] }).success && (status === "draft" || status === "rejected");
  const canAnswer = can({ decision: ["approve"] }).success && status === "proposed";
  const period = { start: new Date(baseline.from), end: new Date(baseline.to) };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/decisions" />}>Decisions</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <PageHeader
            title={title}
            description={`${scenarioScope(scenario)}, ${formatDateRange(period, { year: true })}`}
          />
        </div>
        <a
          href={`/decisions/${id}/pdf`}
          download
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <HugeiconsIcon icon={Download04Icon} aria-hidden data-icon="inline-start" />
          Download PDF
        </a>
      </div>
      <DecisionStages status={status} />
      <RecordLayout
        aside={
          <>
            <RecordSection title="What is tested">
              <Facts facts={facts.tested} />
            </RecordSection>
            <RecordSection
              title="Why now"
              description="The sales it is based on, compared with the same number of days before."
            >
              <Facts facts={facts.now} />
            </RecordSection>
            {facts.causes.length > 0 && (
              <RecordSection title="What moved gross profit">
                <Facts facts={facts.causes} />
              </RecordSection>
            )}
            <DecisionHistory history={decision.history} />
          </>
        }
      >
        {canAnswer && <DecisionAnswerForm id={id} version={version} />}
        {canEdit ? (
          <DecisionEditor key={version} decision={decision} />
        ) : (
          <>
            <Text title="Recommendation" text={recommendation} />
            <Text title="Risks and assumptions" text={assumptions} />
          </>
        )}
        <ScenarioOutcome baseline={baseline} result={scenario.result} />
      </RecordLayout>
    </>
  );
}

function Facts({ facts }: { facts: { label: string; value: string }[] }) {
  return (
    <PropertyList>
      {facts.map(({ label, value }) => (
        <Property key={label} label={label}>
          <span className="tabular-nums">{value}</span>
        </Property>
      ))}
    </PropertyList>
  );
}

function Text({ title, text }: { title: string; text: string }) {
  return (
    <RecordSection title={title}>
      <p className="max-w-prose whitespace-pre-line">{text || "Nothing written yet."}</p>
    </RecordSection>
  );
}
