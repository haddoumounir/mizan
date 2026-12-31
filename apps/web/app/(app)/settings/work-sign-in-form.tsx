"use client";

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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select";
import { t, tl } from "@workspace/ui/lib/language";
import { useState } from "react";
import { type LoginServerKind, loginServers } from "@/lib/login-servers";
import { RedirectAddress } from "./redirect-address";

export function WorkSignInForm({ companyId }: { companyId: string }) {
  const [kind, setKind] = useState<LoginServerKind>("microsoft");
  const { pending, error, submit } = useSubmit();
  const server = loginServers[kind];

  function connect(form: FormData) {
    const read = (name: string) => String(form.get(name)).trim();
    const { issuer, ...endpoints } = server.addresses(read("address").toLowerCase());
    submit(() =>
      authClient.sso.register({
        providerId: companyId,
        organizationId: companyId,
        domain: read("domain").toLowerCase(),
        issuer,
        oidcConfig: {
          clientId: read("clientId"),
          clientSecret: read("clientSecret"),
          scopes: ["openid", "email", "profile"],
          skipDiscovery: true,
          ...endpoints,
        },
      }),
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("Work sign-in")}</CardTitle>
        <CardDescription>
          {t("Let your staff sign in with their work account. New people join as Viewer.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="max-w-lg" onSubmit={onSubmit(connect)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="kind">{t("Your login system")}</FieldLabel>
              <NativeSelect
                id="kind"
                value={kind}
                onChange={(event) => setKind(event.target.value as LoginServerKind)}
              >
                {Object.entries(loginServers).map(([value, { name }]) => (
                  <NativeSelectOption key={value} value={value}>
                    {name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <RedirectAddress companyId={companyId} />
            <Field>
              <FieldLabel htmlFor="address">{tl(server.field)}</FieldLabel>
              <Input
                key={kind}
                id="address"
                name="address"
                placeholder={server.placeholder}
                pattern={server.pattern}
                title={t("Looks like {placeholder}", { placeholder: server.placeholder })}
                autoComplete="off"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="clientId">{t("Client ID")}</FieldLabel>
              <Input id="clientId" name="clientId" autoComplete="off" required />
            </Field>
            <Field>
              <FieldLabel htmlFor="clientSecret">{t("Client secret")}</FieldLabel>
              <Input
                id="clientSecret"
                name="clientSecret"
                type="password"
                autoComplete="off"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="domain">{t("Email domain")}</FieldLabel>
              <Input
                id="domain"
                name="domain"
                placeholder="acme.com"
                pattern="[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}"
                title={t("Looks like acme.com")}
                autoComplete="off"
                required
              />
              <FieldDescription>
                {t("You will prove that your company owns it in the next step.")}
              </FieldDescription>
            </Field>
            <FieldError>{error}</FieldError>
            <SubmitButton pending={pending} className="self-start">
              {t("Connect")}
            </SubmitButton>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
