"use client";

import { CodeField } from "@workspace/app/components/code-field";
import { PasswordField } from "@workspace/app/components/password-field";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { onSubmit } from "@workspace/app/lib/on-submit";
import { useSubmit } from "@workspace/app/lib/use-submit";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { FieldDescription, FieldError, FieldGroup } from "@workspace/ui/components/field";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { CopyValue } from "@/components/copy-value";

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <FieldGroup>
      <FieldDescription>
        {t(
          "Save these codes somewhere safe. Each one signs you in once if you lose your phone. They are not shown again.",
        )}
      </FieldDescription>
      <ul className="grid max-w-sm grid-cols-2 gap-2 font-mono" dir="ltr">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
    </FieldGroup>
  );
}

export function TwoFactor({ enabled }: { enabled: boolean }) {
  const [setup, setSetup] = useState<{ totpURI: string; backupCodes: string[] }>();
  const [savedCodes, setSavedCodes] = useState<string[]>();
  const { pending, error, submit } = useSubmit();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Two-factor sign-in")}</CardTitle>
        <CardDescription>
          {enabled
            ? t("On. Signing in needs your password and a code from your phone.")
            : t("Off. Turn it on to also ask for a code from your phone when you sign in.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {savedCodes && <BackupCodes codes={savedCodes} />}

        {!enabled && setup && (
          <form
            className="max-w-sm"
            onSubmit={onSubmit((form) =>
              submit(
                () => authClient.twoFactor.verifyTotp({ code: String(form.get("code")) }),
                () => {
                  setSavedCodes(setup.backupCodes);
                  setSetup(undefined);
                  toast.add({ title: t("Two-factor is on"), type: "success" });
                },
              ),
            )}
          >
            <FieldGroup>
              <FieldDescription>
                {t("Scan this with an authenticator app, then enter the code it shows.")}
              </FieldDescription>
              {/* A white border, because phones cannot read it on a dark background. */}
              <QRCodeSVG value={setup.totpURI} size={176} marginSize={2} title={t("Setup code")} />
              <CopyValue
                label={t("Or type this key")}
                value={new URL(setup.totpURI).searchParams.get("secret") ?? ""}
              />
              <CodeField label={t("Code from the app")} />
              <FieldError>{error}</FieldError>
              <SubmitButton pending={pending} className="self-start">
                {t("Turn on")}
              </SubmitButton>
            </FieldGroup>
          </form>
        )}

        {!enabled && !setup && (
          <form
            className="max-w-sm"
            onSubmit={onSubmit((form) =>
              submit(
                () => authClient.twoFactor.enable({ password: String(form.get("password")) }),
                ({ data }) => {
                  if (data && "totpURI" in data) setSetup(data);
                },
              ),
            )}
          >
            <FieldGroup>
              <PasswordField id="password" label={t("Your password")} />
              <FieldError>{error}</FieldError>
              <SubmitButton pending={pending} className="self-start">
                {t("Set up two-factor")}
              </SubmitButton>
            </FieldGroup>
          </form>
        )}

        {enabled && (
          <form
            className="max-w-sm"
            onSubmit={onSubmit((form) => {
              const password = String(form.get("password"));
              if (form.get("action") === "codes") {
                submit(
                  () => authClient.twoFactor.generateBackupCodes({ password }),
                  ({ data }) => setSavedCodes(data?.backupCodes),
                );
              } else {
                submit(
                  () => authClient.twoFactor.disable({ password }),
                  () => {
                    setSavedCodes(undefined);
                    toast.add({ title: t("Two-factor is off"), type: "success" });
                  },
                );
              }
            })}
          >
            <FieldGroup>
              <PasswordField id="password" label={t("Your password")} />
              <FieldError>{error}</FieldError>
              <div className="flex flex-wrap gap-2">
                <SubmitButton pending={pending} variant="outline" name="action" value="codes">
                  {t("New backup codes")}
                </SubmitButton>
                <SubmitButton pending={pending} variant="destructive" name="action" value="off">
                  {t("Turn off")}
                </SubmitButton>
              </div>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
