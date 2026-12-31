import { buttonVariants } from "@workspace/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty";
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";
import { DemoButton } from "./demo-button";

export function NoSales({ canImport }: { canImport: boolean }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{t("No sales data yet")}</EmptyTitle>
        <EmptyDescription>
          {canImport
            ? t("Import a sales file, or look around with two years of made-up sales first.")
            : t("An admin or analyst will import your company's sales here.")}
        </EmptyDescription>
      </EmptyHeader>
      {canImport && (
        <EmptyContent>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/data" className={buttonVariants()}>
              {t("Import sales")}
            </Link>
            <DemoButton />
          </div>
        </EmptyContent>
      )}
    </Empty>
  );
}
