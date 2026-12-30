import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access";

export const ac = createAccessControl({
  ...defaultStatements,
  data: ["read", "import", "delete"],
  decision: ["write", "approve"],
});

/** What each company role may do. Shared, so the web app hides what the API would refuse. */
export const roles = {
  owner: ac.newRole({
    ...ownerAc.statements,
    data: ["read", "import", "delete"],
    decision: ["write", "approve"],
  }),
  admin: ac.newRole({
    ...adminAc.statements,
    data: ["read", "import", "delete"],
    decision: ["write", "approve"],
  }),
  analyst: ac.newRole({
    ...memberAc.statements,
    data: ["read", "import"],
    decision: ["write"],
  }),
  // Visitors trying the demo: they cannot send invitations, upload files or change settings.
  demo: ac.newRole({ ...memberAc.statements, data: ["read"], decision: ["write", "approve"] }),
  // Shown as "Viewer". SSO can only assign "member" or "admin", so the name stays.
  member: ac.newRole({ ...memberAc.statements, data: ["read"] }),
};
export type CompanyRole = keyof typeof roles;
