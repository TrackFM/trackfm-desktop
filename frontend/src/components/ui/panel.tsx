import { createContext, useContext, useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { RegisterableHotkey } from "@tanstack/react-hotkeys";
import type { PropsWithChildren } from "react";
import { usePanels } from "@/stores/panels";
import { cn } from "@/lib/utils";

interface PanelProps extends PropsWithChildren {
  name: string;
  group?: string;
  shortcut?: RegisterableHotkey;
  side: "left" | "right";
}

const PanelSwitchingContext = createContext(false);

export function Panel({ name, side, group, shortcut, children }: PanelProps) {
  const switching = useContext(PanelSwitchingContext);

  const { panels, registerPanel, togglePanel } = usePanels(
    useShallow((state) => ({
      panels: state.panels,
      registerPanel: state.registerPanel,
      togglePanel: state.togglePanel,
    })),
  );

  const panel = panels[name];
  const open = panel?.open ?? false;

  const [mounted, setMounted] = useState(open);

  if (open && !mounted) setMounted(true);
  if (!open && mounted && switching) setMounted(false);

  useEffect(() => registerPanel(name, group), [name, group, registerPanel]);

  useHotkey(shortcut ?? ",", () => togglePanel(name), {
    enabled: Boolean(shortcut),
  });

  return (
    <aside
      data-panel={name}
      data-state={open ? "open" : "closed"}
      inert={!open}
      className={cn(
        "relative h-full shrink-0",
        open ? "w-(--panel-width)" : "w-0",
      )}
    >
      <div
        className={cn(
          "absolute inset-y-0 z-20 flex w-(--panel-width) flex-col overflow-hidden bg-background pt-3.25",
          "transition-[translate,visibility] duration-250",
          switching && "transition-none",
          side === "left" ? "left-0 pr-2" : "right-0 pl-2",
          open
            ? "visible translate-x-0"
            : [
                "invisible pointer-events-none",
                side === "left" ? "-translate-x-full" : "translate-x-full",
              ],
        )}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && !open) setMounted(false);
        }}
      >
        {mounted && children}
      </div>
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
      <div
        className="group/panels flex h-full shrink-0"
        data-switching={switching}
      >
        {children}
      </div>
    </PanelSwitchingContext.Provider>
  );
}
