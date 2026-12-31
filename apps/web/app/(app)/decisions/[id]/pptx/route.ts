import { readLanguage } from "@workspace/app/lib/language";
import { inLanguage } from "@workspace/ui/lib/language/server";
import { getDecision, requireCompany } from "@/lib/session";
import { decisionSlides } from "./decision-slides";

export async function GET(_request: Request, { params }: RouteContext<"/decisions/[id]/pptx">) {
  const { company } = await requireCompany();
  const decision = await getDecision((await params).id);
  return new Response(
    new Uint8Array(
      await inLanguage(await readLanguage(), () => decisionSlides(decision, company.name)),
    ),
    {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "content-disposition": `attachment; filename="decision-${decision.id.slice(0, 8)}.pptx"`,
        "cache-control": "private, no-store",
      },
    },
  );
}
