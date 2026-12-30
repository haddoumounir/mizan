import type { SCIMOptions } from "@better-auth/scim";
import type { SSOOptions } from "@better-auth/sso";
import { APIError } from "better-auth/api";
import type { DBAdapter } from "better-auth/types";

type Reader = Pick<DBAdapter, "findOne" | "findMany">;
type Provider = {
  providerId: string;
  domain: string;
  organizationId?: string;
  domainVerified?: boolean;
};
type User = { id: string; email: string; emailVerified: boolean; twoFactorEnabled?: boolean };
type Member = { id: string; role: string };

const domainOf = (email: string) => email.slice(email.lastIndexOf("@") + 1).toLowerCase();

const covers = (provider: Provider, email: string) =>
  provider.domain.split(",").some((domain) => domain.trim().toLowerCase() === domainOf(email));

const byId = (id: string) => [{ field: "id", value: id }];

/** True when the company proved, over DNS, that it owns this email's domain. */
async function companyOwnsEmail(database: Reader, organizationId: string, email: string) {
  const providers = await database.findMany<Provider>({
    model: "ssoProvider",
    where: [{ field: "organizationId", value: organizationId }],
  });
  return providers.some((provider) => provider.domainVerified && covers(provider, email));
}

const findMember = (database: Reader, organizationId: string, userId: string) =>
  database.findOne<Member>({
    model: "member",
    where: [
      { field: "organizationId", value: organizationId },
      { field: "userId", value: userId },
    ],
  });

/** Decides whether a work account may sign in, after its login server confirmed who it is. */
export const resolveSsoUser: NonNullable<SSOOptions["resolveUser"]> = async (
  { providerId, providerUser },
  { database },
) => {
  const provider = await database.findOne<Provider>({
    model: "ssoProvider",
    where: [{ field: "providerId", value: providerId }],
  });
  const email = providerUser.email?.toLowerCase();
  // A login server can claim any address, but only the company's own domains were proven.
  if (!provider?.organizationId || !email || !covers(provider, email)) {
    return { action: "reject", code: "email_not_allowed" };
  }

  const user = await database.findOne<User>({
    model: "user",
    where: [{ field: "email", value: email }],
  });
  // Work sign-in does not ask for the second factor this person chose to require.
  if (user?.twoFactorEnabled) return { action: "reject", code: "two_factor_required" };

  const directories = await database.findMany<{ status: string }>({
    model: "scimManagedConnection",
    where: [{ field: "provisioningDomainId", value: provider.organizationId }],
  });
  // Once a directory manages the staff, signing in must not bring back someone it removed.
  if (
    directories.some((directory) => directory.status === "active") &&
    !(user && (await findMember(database, provider.organizationId, user.id)))
  ) {
    return { action: "reject", code: "not_in_directory" };
  }
  return { action: "continue" };
};

/** Directory groups with these names give a role. Any other group gives nothing. */
export const roleByGroup: Record<string, string> = {
  "Mizan Admins": "admin",
  "Mizan Analysts": "analyst",
};

export const directoryIdentity: NonNullable<SCIMOptions["identity"]> = {
  async resolveUser({ provisioningDomainId, resource }, { database }) {
    const user = await database.findOne<User>({
      model: "user",
      where: [{ field: "email", value: resource.primaryEmail.toLowerCase() }],
    });
    if (
      user?.emailVerified &&
      (await companyOwnsEmail(database, provisioningDomainId, user.email))
    ) {
      return { action: "link", userId: user.id, profile: "preserve" };
    }
    return { action: "create" };
  },

  async reconcileUser({ userId, profileSourceId, sources }, { database }) {
    const source = sources.find(({ id }) => id === profileSourceId);
    const user = await database.findOne<User>({ model: "user", where: byId(userId) });
    // Creating a user or changing the email clears emailVerified, so only those get past this.
    if (!source || !user || user.emailVerified) return;
    // Otherwise a directory could move an account to an address it controls and take it over.
    if (!(await companyOwnsEmail(database, source.provisioningDomainId, user.email))) {
      throw new APIError("BAD_REQUEST", {
        schemas: ["urn:ietf:params:scim:api:messages:2.0:Error"],
        status: "400",
        scimType: "invalidValue",
        detail: `Your company has not verified the domain ${domainOf(user.email)} in Mizan`,
      });
    }
    await database.update({
      model: "user",
      where: byId(userId),
      update: { emailVerified: true },
    });
  },
};

export const directoryProjection: NonNullable<SCIMOptions["projection"]> = {
  roles: {
    map: ({ source }) => {
      const role = source.displayName && roleByGroup[source.displayName];
      return role ? [role] : [];
    },
    exists: ({ role }) => Object.values(roleByGroup).includes(role),
  },

  async reconcileUser({ provisioningDomainId, userId, active, grants }, { database }) {
    const member = await findMember(database, provisioningDomainId, userId);
    // The directory never changes owners, so a mistake there cannot lock a company out.
    if (member?.role.split(",").includes("owner")) return;
    if (!active) {
      if (member) await database.delete({ model: "member", where: byId(member.id) });
      return;
    }
    const granted = new Set(grants.map(({ role }) => role));
    const role = ["admin", "analyst"].find((name) => granted.has(name)) ?? "member";
    if (!member) {
      await database.create({
        model: "member",
        data: { organizationId: provisioningDomainId, userId, role, createdAt: new Date() },
      });
    } else if (member.role !== role) {
      await database.update({ model: "member", where: byId(member.id), update: { role } });
    }
  },
};
