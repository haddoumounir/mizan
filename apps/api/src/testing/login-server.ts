import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

/** A company's OpenID Connect login server that signs in whoever the test says. */
export async function startLoginServer() {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "key", alg: "RS256" };
  const person = { sub: "", email: "", name: "Work Person" };
  let nonce: string | undefined;

  const server = createServer(async (request, response) => {
    response.setHeader("content-type", "application/json");
    if (request.url === "/keys") {
      response.end(JSON.stringify({ keys: [jwk] }));
      return;
    }
    const idToken = await new SignJWT({ ...person, email_verified: true, nonce })
      .setProtectedHeader({ alg: "RS256", kid: "key" })
      .setIssuer(url)
      .setAudience("mizan")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);
    response.end(
      JSON.stringify({ access_token: "token", token_type: "Bearer", id_token: idToken }),
    );
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    url,
    person,
    /** Stands in for the login page: returns where the browser is sent afterwards. */
    approve(authorizationUrl: string) {
      const query = new URL(authorizationUrl).searchParams;
      nonce = query.get("nonce") ?? undefined;
      const callback = new URL(query.get("redirect_uri") ?? "");
      callback.searchParams.set("code", "code");
      callback.searchParams.set("state", query.get("state") ?? "");
      return `${callback.pathname}${callback.search}`.replace(/^\/api/, "");
    },
    close: () => server.close(),
  };
}
