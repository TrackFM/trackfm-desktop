import { create } from "zustand";
import type { authClient } from "@/lib/auth-client";

type BetterAuthUseSession = Awaited<ReturnType<typeof authClient.useSession>>;

interface Session extends BetterAuthUseSession {
  setSession: (session: BetterAuthUseSession) => void;
}

export const useSession = create<Session>((set) => ({
  data: null,
  error: null,
  isPending: false,
  isRefetching: false,
  refetch: async () => {},
  setSession: (data) => set({ ...data }),
}));
