import {
  AddCircleIcon,
  AiMagicIcon,
  Calendar03Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  PencilEdit02Icon,
  SentIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Decision, DecisionAction } from "@workspace/contracts";
import {
  ActivityFeed,
  ActivityFeedItem,
  ActivityIcon,
  ActivityTime,
  type ActivityTone,
} from "@workspace/ui/components/dashboardblocks/activity-feed";
import { RecordSection } from "@workspace/ui/components/dashboardblocks/record-detail";
import { formatDate } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";

const actions: Record<
  DecisionAction,
  { icon: typeof SentIcon; tone: ActivityTone; words: string }
> = {
  created: { icon: AddCircleIcon, tone: "neutral", words: "started this decision" },
  drafted: { icon: AiMagicIcon, tone: "accent", words: "asked the AI for a draft" },
  edited: { icon: PencilEdit02Icon, tone: "neutral", words: "changed the text" },
  proposed: { icon: SentIcon, tone: "info", words: "sent it for approval" },
  approved: { icon: CheckmarkCircle02Icon, tone: "success", words: "approved it" },
  rejected: { icon: CancelCircleIcon, tone: "danger", words: "rejected it" },
  started: { icon: Calendar03Icon, tone: "neutral", words: "entered the day it started" },
};

export function DecisionHistory({ history }: Pick<Decision, "history">) {
  const now = new Date();
  return (
    <RecordSection title={t("History")}>
      <ActivityFeed aria-label={t("History of this decision")}>
        {history.map(({ id, at, userName, action, comment, content }) => {
          const { icon, tone, words } = actions[action];
          return (
            <ActivityFeedItem key={id} connector className="pb-5 last:pb-0">
              <ActivityIcon
                className="ring-background"
                icon={<HugeiconsIcon icon={icon} />}
                tone={tone}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1.5 text-sm">
                <p>
                  <span className="font-medium">{userName}</span>{" "}
                  <span className="text-muted-foreground">{tl(words)}</span>
                </p>
                <ActivityTime date={new Date(at)} now={now} />
                {comment && (
                  <blockquote className="border-s-2 ps-3">
                    {action === "started" ? formatDate(comment, "date") : comment}
                  </blockquote>
                )}
                {action === "edited" && content && (
                  <details>
                    <summary className="cursor-pointer text-xs text-muted-foreground">
                      {t("See the text")}
                    </summary>
                    <div className="mt-1 flex flex-col gap-2 border-s-2 ps-3 whitespace-pre-line">
                      <p className="font-medium">{content.title}</p>
                      <p>{content.recommendation}</p>
                      <p>{content.assumptions}</p>
                    </div>
                  </details>
                )}
              </div>
            </ActivityFeedItem>
          );
        })}
      </ActivityFeed>
    </RecordSection>
  );
}
