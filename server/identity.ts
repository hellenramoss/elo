import { createRemoteJWKSet, jwtVerify } from "jose";
const resolvers = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
export async function userFromToken(
  header: string | undefined,
  authUrl: string,
): Promise<string | null> {
  if (!header?.startsWith("Bearer ") || header.length > 16000) return null;
  const url = new URL(authUrl);
  if (url.protocol !== "https:") throw new Error("Invalid auth configuration");
  let keys = resolvers.get(authUrl);
  if (!keys) {
    keys = createRemoteJWKSet(
      new URL(authUrl.replace(/\/$/, "") + "/.well-known/jwks.json"),
    );
    resolvers.set(authUrl, keys);
  }
  try {
    const { payload } = await jwtVerify(header.slice(7), keys, {
      algorithms: ["EdDSA"],
      issuer: url.origin,
      audience: url.origin,
      requiredClaims: ["sub", "exp", "iat"],
    });
    return typeof payload.sub === "string" &&
      payload.sub.length > 0 &&
      payload.sub.length <= 200 &&
      payload.banned !== true
      ? payload.sub
      : null;
  } catch {
    return null;
  }
}
