import { renderToBuffer } from "@react-pdf/renderer";
import { readLanguage } from "@workspace/app/lib/language";
import { inLanguage } from "@workspace/ui/lib/language/server";
import { getDecision, requireCompany } from "@/lib/session";
import { DecisionPdf } from "./decision-pdf";

export async function GET(_request: Request, { params }: RouteContext<"/decisions/[id]/pdf">) {
  const { company } = await requireCompany();
  const decision = await getDecision((await params).id);
  const file = await inLanguage(await readLanguage(), () =>
    renderToBuffer(<DecisionPdf decision={decision} company={company.name} />),
  );
  return new Response(new Uint8Array(file), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="decision-${decision.id.slice(0, 8)}.pdf"`,
      "cache-control": "private, no-store",
    },
  });
}
