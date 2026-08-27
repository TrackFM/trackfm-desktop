import { Events } from "@wailsio/runtime";
import { Suspense, lazy, useEffect } from "react";
import type { PropsWithChildren } from "react";
import type { SettingsData } from "@services/models";
import { useSettings } from "@/stores/settings";

const DevPanel = import.meta.env.DEV
  ? lazy(() => import("@/components/dev/dev-panel"))
  : () => null;

export default function AppContext({ children }: PropsWithChildren) {
  const loadSettings = useSettings((s) => s.load);
  const color = useSettings((s) => s.settings?.primaryColor);

  useEffect(() => {
    loadSettings();

    const handler = ({ data }: { data: SettingsData }) => {
      useSettings.setState({ settings: data });
    };
    const unsub = Events.On("settings:updated", handler);

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!color) return;

    document.documentElement.style.setProperty("--primary", color);
  }, [color]);

  return (
    <>
      {children}
      <Suspense fallback={null}>
        <DevPanel />
      </Suspense>
    </>
  );
}
