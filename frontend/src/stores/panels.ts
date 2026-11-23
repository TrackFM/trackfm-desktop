import { create } from "zustand";
import type { StoreApi } from "zustand";

type PanelState = {
  group?: string;
  open: boolean;
};

interface Panels {
  panels: Partial<Record<string, PanelState>>;
  registerPanel: (key: string, group?: string) => void;
  unregisterPanel: (key: string) => void;

  open: (key: string) => void;
  close: (key: string) => void;
  togglePanel: (key: string) => void;
}

function updatePanelState(
  store: StoreApi<Panels>,
  key: string,
  state: boolean,
) {
  const { getState: get, setState: set } = store;
  const { panels } = get();

  const currentPanel = panels[key];
  if (!currentPanel) return panels;

  if (state === currentPanel.open) return;

  const group = currentPanel.group;

  const updatedPanels = Object.fromEntries(
    Object.entries(panels).map(([k, val]) => {
      if (!val) return [k, val];

      if (k === key) {
        window.localStorage.setItem(
          `panel:${k}:${val.group ?? "ungrouped"}`,
          state.toString(),
        );
        return [k, { ...val, open: state }];
      }

      if (group && val.group === group && state && val.open) {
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

  set({ panels: updatedPanels });
}

export const usePanels = create<Panels>((set, get, store) => ({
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
  open: (key) => updatePanelState(store, key, true),
  close: (key) => updatePanelState(store, key, false),
  togglePanel: (key) => {
    const nextState = !get().panels[key]?.open;

    return updatePanelState(store, key, nextState);
  },
}));
