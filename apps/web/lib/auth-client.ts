// Better Auth React client pointing at the Express API with the organization plugin.
import { organizationClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const authClient = createAuthClient({
  baseURL: apiUrl,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [organizationClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
