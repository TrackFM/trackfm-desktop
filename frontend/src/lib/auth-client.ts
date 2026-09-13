import { createAuthClient } from "better-auth/react";
import { GetAuthToken } from "@services/authservice";

export const authClient = createAuthClient({
  baseURL: "http://localhost:3000",
  fetchOptions: {
    credentials: "omit",
    auth: {
      type: "Bearer",
      token: async () => await GetAuthToken(),
    },
  },
});
