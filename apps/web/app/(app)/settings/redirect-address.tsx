"use client";

import { t } from "@workspace/ui/lib/language";
import { useSyncExternalStore } from "react";
import { CopyValue } from "@/components/copy-value";

const never = () => () => {};

/** The address a login server sends people back to. */
export function RedirectAddress({ companyId }: { companyId: string }) {
  const origin = useSyncExternalStore(
    never,
    () => window.location.origin,
    () => "",
  );
  return (
    <CopyValue
      label={t("Redirect address to add in your login system")}
      value={`${origin}/api/auth/sso/callback/${companyId}`}
    />
  );
}
