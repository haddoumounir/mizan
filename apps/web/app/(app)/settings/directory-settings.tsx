"use client";

import { type Directory, DirectoryToken } from "@workspace/contracts";
import { Badge } from "@workspace/ui/components/badge";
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
import { ConfirmButton } from "@/components/confirm-button";
import { CopyValue } from "@/components/copy-value";
import { SubmitButton } from "@/components/submit-button";
import { useSubmit } from "@/lib/use-submit";

async function askApi(method: "POST" | "DELETE", path = "") {
  const response = await fetch(`/api/directory${path}`, { method });
  const body = response.status === 204 ? undefined : await response.json();
  return response.ok
    ? { token: method === "POST" ? DirectoryToken.parse(body) : undefined }
    : { error: { status: response.status, message: body?.message as string | undefined } };
}

const day = (date: string) => new Date(date).toISOString().slice(0, 10);

export function DirectorySettings({ directory }: { directory: Directory }) {
  const [token, setToken] = useState<DirectoryToken>();
  const { pending, error, submit } = useSubmit();
  const { connection, verifiedDomains } = directory;
  const showToken = (result: { token?: DirectoryToken }) => setToken(result.token);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Staff directory
          {connection && <Badge variant="secondary">On</Badge>}
        </CardTitle>
        <CardDescription>
          Let your IT system add and remove people automatically (SCIM). People in the group “Mizan
          Admins” become Admin, those in “Mizan Analysts” become Analyst, and everyone else becomes
          Viewer.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className="max-w-lg">
          {token && (
            <>
              <FieldDescription>
                Paste both into your directory now. The token is not shown again.
              </FieldDescription>
              <CopyValue label="Address" value={token.url} />
              <CopyValue label="Token" value={token.token} />
            </>
          )}
          {connection && (
            <FieldDescription>
              {connection.lastUsedAt
                ? `Your directory last connected on ${day(connection.lastUsedAt)}.`
                : "Your directory has not connected yet."}{" "}
              The token stops working on {day(connection.expiresAt)}.
            </FieldDescription>
          )}
          {!connection && !verifiedDomains.length && (
            <FieldDescription>
              Set up work sign-in and verify your domain first. A directory can only manage people
              on a domain you own.
            </FieldDescription>
          )}
          <FieldError>{error}</FieldError>
          {!connection && verifiedDomains.length > 0 && (
            <SubmitButton
              type="button"
              className="self-start"
              pending={pending}
              onClick={() => submit(() => askApi("POST"), showToken)}
            >
              Connect a directory
            </SubmitButton>
          )}
        </FieldGroup>
      </CardContent>
      {connection && (
        <CardFooter className="flex flex-wrap gap-2">
          <ConfirmButton
            label="Replace token"
            title="Replace the token?"
            description="The current token stops working at once, so your directory cannot update people until you give it the new one."
            request={() => askApi("POST", "/token")}
            onDone={showToken}
          />
          <ConfirmButton
            label="Disconnect"
            title="Disconnect the directory?"
            description="Everyone it manages loses access to this company at once, except owners. You would have to invite them again."
            request={() => askApi("DELETE")}
            onDone={() => setToken(undefined)}
          />
        </CardFooter>
      )}
    </Card>
  );
}
