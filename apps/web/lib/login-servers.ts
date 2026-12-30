/** Where each kind of login server answers. Mizan is told these, so it never has to go looking. */
export const loginServers = {
  microsoft: {
    name: "Microsoft Entra ID",
    field: "Directory (tenant) ID",
    placeholder: "00000000-0000-0000-0000-000000000000",
    addresses: (tenant: string) => {
      const base = `https://login.microsoftonline.com/${tenant}`;
      return {
        issuer: `${base}/v2.0`,
        authorizationEndpoint: `${base}/oauth2/v2.0/authorize`,
        tokenEndpoint: `${base}/oauth2/v2.0/token`,
        jwksEndpoint: `${base}/discovery/v2.0/keys`,
      };
    },
    // "common" and "organizations" would let in people from any company.
    pattern: "[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}",
  },
  okta: {
    name: "Okta",
    field: "Okta address",
    placeholder: "acme.okta.com",
    addresses: (host: string) => {
      const base = `https://${host}`;
      return {
        issuer: base,
        authorizationEndpoint: `${base}/oauth2/v1/authorize`,
        tokenEndpoint: `${base}/oauth2/v1/token`,
        jwksEndpoint: `${base}/oauth2/v1/keys`,
      };
    },
    pattern: "[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}",
  },
};

export type LoginServerKind = keyof typeof loginServers;
