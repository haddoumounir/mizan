import { randomUUID } from "node:crypto";
import {
  ConflictException,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  NotFoundException,
  Post,
} from "@nestjs/common";
import { OrgRoles, Session } from "@thallesp/nestjs-better-auth";
import type { Directory, DirectoryToken } from "@workspace/contracts";
import { and, eq } from "drizzle-orm";
import type { Auth } from "./auth.js";
import { Database } from "./database.js";
import { AUTH } from "./database.module.js";
import { env } from "./env.js";
import { ssoProvider } from "./schema.js";

type Caller = { user: { id: string }; session: { activeOrganizationId: string } };

const scopes = [
  "scim.users.read",
  "scim.users.write",
  "scim.groups.read",
  "scim.groups.write",
] as const;
const inOneYear = () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
const url = `${env.WEB_URL}/api/auth/scim/v2`;

/** Lets a company's owners and admins connect the directory that manages its staff. */
@OrgRoles(["owner", "admin"])
@Controller("api/directory")
export class DirectoryController {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly database: Database,
  ) {}

  @Get()
  async show(@Session() { session }: Caller): Promise<Directory> {
    const organizationId = session.activeOrganizationId;
    const [verifiedDomains, connection] = await Promise.all([
      this.verifiedDomains(organizationId),
      this.findConnection(organizationId),
    ]);
    const credential = connection?.credentials.find(({ status }) => status === "active");
    return {
      verifiedDomains,
      connection: credential
        ? {
            expiresAt: credential.expiresAt.toISOString(),
            lastUsedAt: credential.lastUsedAt?.toISOString() ?? null,
          }
        : null,
    };
  }

  @Post()
  @Header("Cache-Control", "no-store")
  async connect(@Session() { user, session }: Caller): Promise<DirectoryToken> {
    const provisioningDomainId = session.activeOrganizationId;
    if (!(await this.verifiedDomains(provisioningDomainId)).length) {
      throw new ConflictException("Verify your company's domain first");
    }
    if (await this.findConnection(provisioningDomainId)) {
      throw new ConflictException("A directory is already connected");
    }
    const { token } = await this.auth.api.createSCIMManagedConnection({
      body: {
        creationRequestId: randomUUID(),
        provisioningDomainId,
        actorId: user.id,
        scopes: [...scopes],
        expiresAt: inOneYear(),
      },
    });
    return { url, token };
  }

  /** Replaces the token. The old one stops working at once. */
  @Post("token")
  @Header("Cache-Control", "no-store")
  async replaceToken(@Session() { user, session }: Caller): Promise<DirectoryToken> {
    const provisioningDomainId = session.activeOrganizationId;
    const { connection, credentials } = await this.getConnection(provisioningDomainId);
    const { connectionId } = connection;
    const target = { connectionId, provisioningDomainId, actorId: user.id };
    const { token } = await this.auth.api.rotateSCIMManagedCredential({
      body: { ...target, scopes: [...scopes], expiresAt: inOneYear() },
    });
    for (const { credentialId, status } of credentials) {
      if (status !== "active") continue;
      await this.auth.api.revokeSCIMManagedCredential({ body: { ...target, credentialId } });
    }
    return { url, token };
  }

  /** Everyone the directory added loses access to the company. */
  @Delete()
  @HttpCode(204)
  async disconnect(@Session() { user, session }: Caller) {
    const provisioningDomainId = session.activeOrganizationId;
    const { connectionId } = (await this.getConnection(provisioningDomainId)).connection;
    await this.auth.api.decommissionSCIMManagedConnection({
      body: { connectionId, provisioningDomainId, actorId: user.id },
    });
  }

  private async verifiedDomains(organizationId: string) {
    const providers = await this.database.db
      .select({ domain: ssoProvider.domain })
      .from(ssoProvider)
      .where(
        and(eq(ssoProvider.organizationId, organizationId), eq(ssoProvider.domainVerified, true)),
      );
    return providers.flatMap(({ domain }) => domain.split(",").map((name) => name.trim()));
  }

  private async findConnection(provisioningDomainId: string) {
    const { connections } = await this.auth.api.listSCIMManagedConnections({
      body: { provisioningDomainId },
    });
    // One still being disconnected can be disconnected again, which finishes the job.
    const current = connections.find(({ status }) => status !== "decommissioned");
    if (!current) return undefined;
    const { connectionId } = current;
    return this.auth.api.getSCIMManagedConnection({
      body: { connectionId, provisioningDomainId },
    });
  }

  private async getConnection(provisioningDomainId: string) {
    const connection = await this.findConnection(provisioningDomainId);
    if (!connection) throw new NotFoundException("No directory is connected");
    return connection;
  }
}
