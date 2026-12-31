import { tl } from "@workspace/ui/lib/language";
import type { ComponentProps } from "react";
import { givenRoles, roleNames } from "@/lib/roles";
import { Choice } from "./choice";

export type GivenRole = (typeof givenRoles)[number];

export function RoleSelect(props: Omit<ComponentProps<typeof Choice<GivenRole>>, "items">) {
  return (
    <Choice
      items={givenRoles.map((role) => ({ value: role, label: tl(roleNames[role]) }))}
      {...props}
    />
  );
}
