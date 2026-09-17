import { createAuthClient } from "better-auth/react";
import { GetAuthToken } from "@services/internal/services/authservice";

export const authClient = createAuthClient({
  baseURL: "https://dev.douru.fr",
  fetchOptions: {
    credentials: "omit",
    auth: {
      type: "Bearer",
      token: async () => await GetAuthToken(),
    },
  },
});
