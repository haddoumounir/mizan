"use client";

import { ConfirmButton } from "@workspace/app/components/confirm-button";
import { SubmitButton } from "@workspace/app/components/submit-button";
import { api } from "@workspace/app/lib/api";
import { useSubmit } from "@workspace/app/lib/use-submit";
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
import { CopyValue } from "@/components/copy-value";

const day = (date: string) => new Date(date).toISOString().slice(0, 10);

export function DirectorySettings({ directory }: { directory: Directory }) {
  const [token, setToken] = useState<DirectoryToken>();
  const { pending, error, submit } = useSubmit();
  const { connection, verifiedDomains } = directory;
  const showToken = (result: { data?: DirectoryToken }) => setToken(result.data);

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
              onClick={() =>
                submit(() => api("POST", "/directory", { answer: DirectoryToken }), showToken)
              }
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
            request={() => api("POST", "/directory/token", { answer: DirectoryToken })}
            onDone={showToken}
          />
          <ConfirmButton
            label="Disconnect"
            title="Disconnect the directory?"
            description="Everyone it manages loses access to this company at once, except owners. You would have to invite them again."
            request={() => api("DELETE", "/directory")}
            onDone={() => setToken(undefined)}
          />
        </CardFooter>
      )}
    </Card>
  );
}
