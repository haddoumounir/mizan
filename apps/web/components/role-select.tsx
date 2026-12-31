import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select";
import { tl } from "@workspace/ui/lib/language";
import type { ComponentProps } from "react";
import { givenRoles, roleNames } from "@/lib/roles";

export type GivenRole = (typeof givenRoles)[number];

export function RoleSelect(props: ComponentProps<typeof NativeSelect>) {
  return (
    <NativeSelect {...props}>
      {givenRoles.map((role) => (
        <NativeSelectOption key={role} value={role}>
          {tl(roleNames[role])}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
