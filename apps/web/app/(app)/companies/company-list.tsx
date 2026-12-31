"use client";

import { authClient } from "@workspace/app/lib/auth-client";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { FieldError } from "@workspace/ui/components/field";
import { Table, TableBody, TableCell, TableRow } from "@workspace/ui/components/table";
import { t } from "@workspace/ui/lib/language";
import { useRouter } from "next/navigation";

export function CompanyList({
  companies,
  openId,
}: {
  companies: { id: string; name: string }[];
  openId?: string | null;
}) {
  const router = useRouter();
  const { pending, error, submit } = useSubmit();
  return (
    <>
      <FieldError>{error}</FieldError>
      <Table>
        <TableBody>
          {companies.map(({ id, name }) => (
            <TableRow key={id}>
              <TableCell>{name}</TableCell>
              <TableCell className="text-end">
                {id === openId ? (
                  <Badge variant="secondary">{t("Open")}</Badge>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    aria-label={t("Open {name}", { name })}
                    onClick={() =>
                      submit(
                        () => authClient.organization.setActive({ organizationId: id }),
                        () => router.push("/overview"),
                      )
                    }
                  >
                    {t("Open")}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
