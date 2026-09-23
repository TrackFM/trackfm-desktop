import { create } from "zustand";

type PanelState = {
  group?: string;
  open: boolean;
};

interface Panels {
  panels: Partial<Record<string, PanelState>>;
  registerPanel: (key: string, group?: string) => void;
  unregisterPanel: (key: string) => void;
  togglePanel: (key: string) => void;
}

export const usePanels = create<Panels>((set) => ({
  panels: {},
  registerPanel: (key, group) =>
    set((prev) => {
      if (prev.panels[key]) return prev;

      const stored = window.localStorage.getItem(
        `panel:${key}:${group ?? "ungrouped"}`,
      );
      const isOpen = stored === "true";

      return {
        panels: {
          ...prev.panels,
          [key]: { group, open: isOpen },
        },
      };
    }),
  unregisterPanel: (key) =>
    set((prev) => {
      if (!(key in prev.panels)) return prev;
      const { [key]: _removed, ...rest } = prev.panels;
      return { panels: rest };
    }),

  togglePanel: (key) =>
    set((prev) => {
      const currentPanel = prev.panels[key];
      if (!currentPanel) return prev;

      const group = currentPanel.group;
      const nextState = !currentPanel.open;

      const updatedPanels = Object.fromEntries(
        Object.entries(prev.panels).map(([k, val]) => {
          if (!val) return [k, val];

          if (k === key) {
            window.localStorage.setItem(
              `panel:${k}:${val.group ?? "ungrouped"}`,
              nextState.toString(),
            );
            return [k, { ...val, open: nextState }];
          }

          if (group && val.group === group && nextState && val.open) {
            window.localStorage.setItem(`panel:${k}:${group}`, "false");
            return [k, { ...val, open: false }];
          }

          window.localStorage.setItem(
            `panel:${k}:${val.group ?? "ungrouped"}`,
            val.open.toString(),
          );

          return [k, val];
        }),
      );

      return { panels: updatedPanels };
    }),
}));
