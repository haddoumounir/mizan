import type { CompanyRole } from "@workspace/contracts";

export const roleNames: Record<CompanyRole, string> = {
  owner: "Owner",
  admin: "Admin",
  analyst: "Analyst",
  member: "Viewer",
  demo: "Demo visitor",
};

/** The roles an admin can give. Owners are the people who created the company. */
export const givenRoles = ["admin", "analyst", "member"] as const satisfies CompanyRole[];
