import { ssoClient } from "@better-auth/sso/client";
import { roles } from "@workspace/contracts";
import {
  adminClient,
  anonymousClient,
  emailOTPClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";

/** What the browser and the server ask the API for. */
export const plugins = [
  organizationClient({ roles }),
  emailOTPClient(),
  twoFactorClient(),
  adminClient(),
  anonymousClient(),
  ssoClient({ domainVerification: { enabled: true } }),
];
