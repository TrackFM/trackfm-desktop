import { Suspense, lazy, useEffect, useState } from "react";
import { LogoFull } from "./brand/logo";
import Loader from "./ui/loader";
import type { PropsWithChildren } from "react";
import { useSettings } from "@/stores/settings";
import { useTasks } from "@/stores/tasks";
import { usePlayer } from "@/stores/player";

const DevPanel = import.meta.env.DEV
  ? lazy(() => import("@/components/dev/dev-panel"))
  : () => null;

export default function AppContext({ children }: PropsWithChildren) {
  const [loading, setLoading] = useState(true);
  const loadSettings = useSettings((s) => s.load);
  const loadTasks = useTasks((t) => t.load);
  const color = useSettings((s) => s.settings?.primaryColor);
  const loadPlayer = usePlayer((s) => s.load);

  useEffect(() => {
    const unsubs: Array<() => void> = [];

    const setup = async () => {
      unsubs.push(loadTasks());
      unsubs.push(await loadSettings());
      await loadPlayer();
      setLoading(false);
    };

    setup();

    return () => unsubs.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    if (!color) return;

    document.documentElement.style.setProperty("--primary", color);
  }, [color]);

  return (
    <>
      {loading ? <AppLoading /> : children}
      <Suspense fallback={null}>
        <DevPanel />
      </Suspense>
    </>
  );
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
