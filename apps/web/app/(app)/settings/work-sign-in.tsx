"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { authClient } from "@workspace/app/lib/auth-client";
import { useSubmit } from "@workspace/app/lib/use-submit";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { FieldDescription, FieldError, FieldGroup } from "@workspace/ui/components/field";
import { useState } from "react";
import { CopyValue } from "@/components/copy-value";
import { RedirectAddress } from "./redirect-address";

export function WorkSignIn({
  companyId,
  domain,
  issuer,
  verified,
}: {
  companyId: string;
  domain: string;
  issuer: string;
  verified: boolean;
}) {
  const [token, setToken] = useState<string>();
  const { pending, error, submit } = useSubmit();
  const providerId = companyId;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Work sign-in
          <Badge variant={verified ? "secondary" : "outline"}>
            {verified ? "On" : "Waiting for your domain"}
          </Badge>
        </CardTitle>
        <CardDescription>
          {verified
            ? `People with an @${domain} address can sign in through ${issuer}.`
            : `Nobody can use it until you prove that your company owns ${domain}.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className="max-w-lg">
          <RedirectAddress companyId={companyId} />
          {!verified && !token && (
            <Button
              className="self-start"
              disabled={pending}
              onClick={() =>
                submit(
                  () => authClient.sso.requestDomainVerification({ providerId }),
                  ({ data }) => setToken(data?.domainVerificationToken),
                )
              }
            >
              Verify {domain}
            </Button>
          )}
          {!verified && token && (
            <>
              <FieldDescription>
                Add this TXT record where {domain} is managed, then check it. New records can take a
                few minutes to appear.
              </FieldDescription>
              <CopyValue label="Record name" value={`_mizan-${providerId}.${domain}`} />
              <CopyValue label="Record value" value={token} />
              <SubmitButton
                type="button"
                className="self-start"
                pending={pending}
                onClick={() =>
                  submit(async () => {
                    const result = await authClient.sso.verifyDomain({ providerId });
                    return result.error?.status === 502
                      ? { error: { message: "The record was not found yet. Try again soon." } }
                      : result;
                  })
                }
              >
                Check the record
              </SubmitButton>
            </>
          )}
          <FieldError>{error}</FieldError>
        </FieldGroup>
      </CardContent>
      <CardFooter>
        <ConfirmButton
          label="Remove work sign-in"
          title="Remove work sign-in?"
          description="Your staff can no longer use their work account. They keep their access and can sign in with a code sent by email."
          request={() => authClient.sso.deleteProvider({ providerId })}
        />
      </CardFooter>
    </Card>
  );
}
