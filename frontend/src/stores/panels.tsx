import { create } from "zustand";

type PanelState = {
  group?: string;
  open: boolean;
};

interface Panels {
  panels: Partial<Record<string, PanelState>>;
  registerPanel: (key: string, group?: string) => void;
  togglePanel: (key: string) => void;
}

export const usePanels = create<Panels>((set) => ({
  panels: {},
  registerPanel: (key, group) =>
    set((prev) => ({
      panels: {
        ...prev.panels,
        [key]: prev.panels[key] ?? {
          group,
          open: false,
          toggleFromSameGroup: false,
        },
      },
    })),
  togglePanel: (key) =>
    set((prev) => {
      const currentPanel = prev.panels[key];
      if (!currentPanel) return prev;

      const group = currentPanel.group;
      const nextState = !currentPanel.open;

      const updatedPanels = Object.fromEntries(
        Object.entries(prev.panels).map(([k, val]) => {
          if (k === key) return [k, { ...val, open: nextState }];

          if (group && val?.group === group && nextState) {
            return [k, { ...val, open: false }];
          }

          return [k, val];
        }),
      );

      return { panels: updatedPanels };
    }),
}));
