import { Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { PageHeader } from "@workspace/app/components/page-header";
import { loadLanguage, pageTitle } from "@workspace/app/lib/language";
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
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";
import { ScenarioOutcome } from "@/components/scenario-outcome";
import { getDecision, getSalesDays, requireCompany } from "@/lib/session";
import { decisionFacts, scenarioScope } from "@/lib/words";
import { DecisionAnswerForm } from "./decision-answer-form";
import { DecisionEditor } from "./decision-editor";
import { DecisionHistory } from "./decision-history";
import { DecisionOutcome } from "./decision-outcome";
import { DecisionStages } from "./decision-stages";

export const generateMetadata = pageTitle("Decision");

export default async function DecisionPage({ params }: PageProps<"/decisions/[id]">) {
  await loadLanguage();
  const { can } = await requireCompany();
  const decision = await getDecision((await params).id);
  const { id, title, status, version, recommendation, assumptions, scenario } = decision;
  const { baseline } = scenario;
  const facts = decisionFacts(scenario);
  const canWrite = can({ decision: ["write"] }).success;
  const canEdit = canWrite && (status === "draft" || status === "rejected");
  const canAnswer = can({ decision: ["approve"] }).success && status === "proposed";
  // The sales of a closed store move to others, which a comparison would miss.
  const days = status === "approved" && !scenario.changes.closing ? await getSalesDays() : null;
  const period = { start: new Date(baseline.from), end: new Date(baseline.to) };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/decisions" />}>
                  {t("Decisions")}
                </BreadcrumbLink>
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
        <div className="flex flex-wrap gap-2">
          {[
            { label: t("Download PDF"), href: `/decisions/${id}/pdf` },
            { label: t("Download slides"), href: `/decisions/${id}/pptx` },
          ].map(({ label, href }) => (
            <a
              key={href}
              href={href}
              download
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <HugeiconsIcon icon={Download04Icon} aria-hidden data-icon="inline-start" />
              {label}
            </a>
          ))}
        </div>
      </div>
      <DecisionStages status={status} />
      <RecordLayout
        aside={
          <>
            <RecordSection title={t("What is tested")}>
              <Facts facts={facts.tested} />
            </RecordSection>
            <RecordSection
              title={t("Why now")}
              description={t(
                "The sales it is based on, compared with the same number of days before.",
              )}
            >
              <Facts facts={facts.now} />
            </RecordSection>
            {facts.causes.length > 0 && (
              <RecordSection title={t("What moved gross profit")}>
                <Facts facts={facts.causes} />
              </RecordSection>
            )}
            <DecisionHistory history={decision.history} />
          </>
        }
      >
        {days && (canWrite || decision.startedOn) && (
          <DecisionOutcome decision={decision} days={days} canWrite={canWrite} />
        )}
        {canAnswer && <DecisionAnswerForm id={id} version={version} />}
        {canEdit ? (
          <DecisionEditor key={version} decision={decision} />
        ) : (
          <>
            <Text title={t("Recommendation")} text={recommendation} />
            <Text title={t("Risks and assumptions")} text={assumptions} />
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
      <p className="max-w-prose whitespace-pre-line">{text || t("Nothing written yet.")}</p>
    </RecordSection>
  );
}
