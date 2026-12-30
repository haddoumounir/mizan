import type { CompanyRole } from "@workspace/contracts";
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select";
import type { ComponentProps } from "react";
import { givenRoles, roleNames } from "@/lib/roles";

export type GivenRole = Exclude<CompanyRole, "owner">;

export function RoleSelect(props: ComponentProps<typeof NativeSelect>) {
  return (
    <NativeSelect {...props}>
      {givenRoles.map((role) => (
        <NativeSelectOption key={role} value={role}>
          {roleNames[role]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
