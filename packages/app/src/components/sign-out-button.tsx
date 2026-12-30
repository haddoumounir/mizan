"use client";

import { Button } from "@workspace/ui/components/button";
import type { ComponentProps } from "react";
import { authClient } from "../lib/auth-client";

export async function signOut() {
  await authClient.signOut();
  window.location.assign("/sign-in");
}

export function SignOutButton(props: ComponentProps<typeof Button>) {
  return (
    <Button {...props} onClick={signOut}>
      Sign out
    </Button>
  );
}
