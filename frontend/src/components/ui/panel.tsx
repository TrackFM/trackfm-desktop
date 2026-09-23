import { createContext, useContext, useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { RegisterableHotkey } from "@tanstack/react-hotkeys";
import type { PropsWithChildren } from "react";
import { usePanels } from "@/stores/panels";
import { cn } from "@/lib/utils";

const TRANSITION_DURATION = 200;

interface PanelProps extends PropsWithChildren {
  name: string;
  group?: string;
  shortcut?: RegisterableHotkey;
  side: "left" | "right";
}

const PanelSwitchingContext = createContext(false);

export function Panel({ name, side, group, shortcut, children }: PanelProps) {
  const [removeStyle, setRemoveStyle] = useState(true);
  const switching = useContext(PanelSwitchingContext);

  const { panels, registerPanel, unregisterPanel, togglePanel } = usePanels(
    useShallow((state) => ({
      panels: state.panels,
      registerPanel: state.registerPanel,
      unregisterPanel: state.unregisterPanel,
      togglePanel: state.togglePanel,
    })),
  );

  const panel = panels[name];

  useEffect(() => {
    registerPanel(name, group);
    return () => unregisterPanel(name);
  }, [name, group]);

  useEffect(() => {
    if (panel?.open) {
      setRemoveStyle(false);
      return;
    }

    const duration = switching ? 0 : TRANSITION_DURATION;
    const timeout = setTimeout(() => setRemoveStyle(true), duration);
    return () => clearTimeout(timeout);
  }, [panel, switching]);

  useHotkey(shortcut ?? ",", () => togglePanel(name), {
    enabled: Boolean(shortcut),
  });

  return (
    <aside
      className={cn(
        "h-full flex flex-col overflow-hidden transition-[width] duration-200 pt-3.25",
        "group-data-[switching=true]/panels:transition-none",
        panel?.open ? "w-(--panel-width)" : "w-0",
        (panel?.open || !removeStyle) && [side === "left" ? "pr-2" : "pl-2"],
      )}
    >
      {children}
    </aside>
  );
}

interface PanelGroupProps extends PropsWithChildren {
  group: string;
}

export function PanelGroup({ group, children }: PanelGroupProps) {
  const panels = usePanels((state) => state.panels);

  const openPanelName = Object.keys(panels).find(
    (k) => panels[k] && panels[k].group === group && panels[k].open,
  );

  const [prevOpenPanelName, setPrevOpenPanelName] = useState<
    string | undefined
  >(openPanelName);
  const [switching, setSwitching] = useState(false);

  if (openPanelName !== prevOpenPanelName) {
    setSwitching(Boolean(prevOpenPanelName && openPanelName));
    setPrevOpenPanelName(openPanelName);
  }

  return (
    <PanelSwitchingContext.Provider value={switching}>
      <div className="group/panels flex h-full" data-switching={switching}>
        {children}
      </div>
    </PanelSwitchingContext.Provider>
  );
}
