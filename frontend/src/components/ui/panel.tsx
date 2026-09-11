import { createContext, useContext, useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import type { PropsWithChildren } from "react";
import { usePanels } from "@/stores/panels";
import { cn } from "@/lib/utils";

const TRANSITION_DURATION = 200;

interface PanelProps extends PropsWithChildren {
  name: string;
  group?: string;
  side: "left" | "right";
}

const PanelSwitchingContext = createContext(false);

export function Panel({ name, side, group, children }: PanelProps) {
  const [removeStyle, setRemoveStyle] = useState(false);
  const switching = useContext(PanelSwitchingContext);

  const { panels, registerPanel } = usePanels(
    useShallow((state) => ({
      panels: state.panels,
      registerPanel: state.registerPanel,
    })),
  );

  const panel = panels[name];

  useEffect(() => registerPanel(name, group), [name, group]);

  useEffect(() => {
    if (panel?.open) {
      setRemoveStyle(false);
      return;
    }

    // pas d'animation en cours pendant un switch -> retire le style tout de suite
    const duration = switching ? 0 : TRANSITION_DURATION;
    const timeout = setTimeout(() => setRemoveStyle(true), duration);
    return () => clearTimeout(timeout);
  }, [panel, switching]);

  return (
    <aside
      className={cn(
        "h-full overflow-hidden transition-[width] duration-200",
        "group-data-[switching=true]/panels:transition-none",
        panel?.open ? "w-(--panel-width)" : "w-0",
        (panel?.open || !removeStyle) && [
          "m-1 py-2",
          side === "left" ? "pl-2" : "pr-2",
        ],
      )}
    >
      {children}
    </aside>
  );
}

interface PanelGroup extends PropsWithChildren {
  group: string;
}

export function PanelGroup({ group, children }: PanelGroup) {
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
      <div className="group/panels flex" data-switching={switching}>
        {children}
      </div>
    </PanelSwitchingContext.Provider>
  );
}
