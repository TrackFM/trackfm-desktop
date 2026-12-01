import { create } from "zustand";
import {
  GetSettings,
  SetSettings,
} from "@services/internal/services/settingsservice";
import { Events } from "@wailsio/runtime";
import type { SettingsData } from "@services/internal/services/models";

const defaultSettings = {
  primaryColor: "#9f8cdc",
  metadata: {
    separator: ";",
    cacheImages: true,
  },
  player: {
    bind: "127.0.0.1",
    port: "",
  },
  sources: [],
  preferedMusicSource: "",
  showBuffered: true,
} satisfies SettingsData;

interface Settings {
  settings: SettingsData;
  loaded: boolean;
  load: () => Promise<() => void>;
  setSettings: (settings: SettingsData) => Promise<void>;
}

export const useSettings = create<Settings>((set) => ({
  settings: defaultSettings,
  loaded: false,
  load: async () => {
    const settings = await GetSettings();
    if (!settings) return () => {};

    set({ settings, loaded: true });

    const handler = ({ data }: { data: SettingsData }) => {
      set({ settings: data });
    };

    return Events.On("settings:updated", handler);
  },
  setSettings: async (settings) => {
    await SetSettings(settings);
  },
}));
