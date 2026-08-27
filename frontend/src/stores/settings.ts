import { create } from "zustand";
import { GetSettings, SetSettings } from "@services/settingsservice";
import type { SettingsData } from "@services/models";

interface Settings {
  settings: SettingsData | null;
  loading: boolean;
  load: () => Promise<void>;
  set: (settings: SettingsData) => Promise<void>;
}

export const useSettings = create<Settings>((set) => ({
  settings: null,
  loading: true,
  load: async () => {
    const settings = await GetSettings();
    set({ settings, loading: false });
  },
  set: async (settings) => {
    await SetSettings(settings);
    set({ settings });
  },
}));
