import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";
export const authClient = import.meta.env.VITE_NEON_AUTH_URL
  ? createAuthClient(import.meta.env.VITE_NEON_AUTH_URL, {
      adapter: BetterAuthReactAdapter({
        fetchOptions: { credentials: "include" },
      }),
    })
  : null;
export type AccountUser = { id: string; name: string; email: string };
export async function accountToken() {
  if (!authClient) throw new Error("Conta não configurada.");
  // Current Managed SDK returns the JWT as session.token (React quickstart).
  // It is read on demand and never copied into localStorage by the app.
  const { data, error } = await authClient.getSession();
  if (error || !data?.session?.token)
    throw new Error("Entre novamente para acessar sua conta.");
  return data.session.token;
}
