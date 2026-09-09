import { create } from "zustand";
import { GetSettings, SetSettings } from "@services/settingsservice";
import { Events } from "@wailsio/runtime";
import type { SettingsData } from "@services/models";

interface Settings {
  settings: SettingsData | null;
  loading: boolean;
  load: () => Promise<() => void>;
  set: (settings: SettingsData) => Promise<void>;
}

export const useSettings = create<Settings>((set) => ({
  settings: null,
  loading: true,
  load: async () => {
    const settings = await GetSettings();
    set({ settings, loading: false });

    const handler = ({ data }: { data: SettingsData }) => {
      set({ settings: data });
    };

    return Events.On("settings:updated", handler);
  },
  set: async (settings) => {
    await SetSettings(settings);
    set({ settings });
  },
}));
