import { Suspense, lazy, useEffect, useReducer } from "react";
import { useShallow } from "zustand/shallow";
import { LogoFull } from "./brand/logo";
import Loader from "./ui/loader";
import type { PropsWithChildren } from "react";
import { useSettings } from "@/stores/settings";
import { useTasks } from "@/stores/tasks";
import { usePlayer } from "@/stores/player";
import { authClient } from "@/lib/auth-client";
import { useSession } from "@/stores/session";

const DevPanel = import.meta.env.DEV
  ? lazy(() => import("@/components/dev/dev-panel"))
  : () => null;

export default function AppContext({ children }: PropsWithChildren) {
  const isSettingsLoaded = useSettings((state) => state.loaded);
  const isTasksLoaded = useTasks((state) => state.loaded);
  const isPlayerLoaded = usePlayer((state) => state.loaded);
  const isSessionPending = useSession((state) => state.isPending);

  const isLoaded =
    isSettingsLoaded && isTasksLoaded && isPlayerLoaded && !isSessionPending;

  return (
    <AppSettings>
      <AppSession>
        <AppTasks>
          <AppPlayer>
            {isLoaded ? children : <AppLoading />}
            <Suspense fallback={null}>
              <DevPanel />
            </Suspense>
          </AppPlayer>
        </AppTasks>
      </AppSession>
    </AppSettings>
  );
}

function AppSettings({ children }: PropsWithChildren) {
  const { load, color } = useSettings(
    useShallow((state) => ({
      load: state.load,
      color: state.settings.primaryColor,
    })),
  );

  useEffect(() => {
    let unsub: (() => void) | null = null;

    const loadSettings = async () => {
      unsub = await load();
    };

    loadSettings();

    return () => unsub?.();
  }, [load]);

  useEffect(() => {
    if (!color) return;

    document.documentElement.style.setProperty("--primary", color);
  }, [color]);

  return children;
}

function AppSession({ children }: PropsWithChildren) {
  const setSession = useSession(useShallow((state) => state.setSession));
  const session = authClient.useSession();

  useEffect(() => setSession(session), [session]);

  return children;
}

function AppTasks({ children }: PropsWithChildren) {
  const load = useTasks((state) => state.load);

  useEffect(() => {
    const unsub = load();

    return () => unsub();
  }, []);

  return children;
}

function AppPlayer({ children }: PropsWithChildren) {
  const load = usePlayer((state) => state.load);

  useEffect(() => {
    const loadPlayer = async () => await load();

    loadPlayer();
  }, []);

  return children;
}

interface AppLoadingProps {
  label?: string;
}

function AppLoading({ label = "Loading" }: AppLoadingProps) {
  return (
    <div className="flex flex-col h-screen w-full p-4 items-center">
      <div className="my-auto flex items-center gap-2">
        <Loader className="size-5" />
        <span>{label}</span>
      </div>

      <LogoFull classNameText="text-lg" />
    </div>
  );
}
