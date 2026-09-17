import { useEffect, useRef, useState } from "react";
import type { SettingsData } from "@services/internal/services/index";
import { useSettings } from "@/stores/settings";

export default function useSettingsEdit<T>(
  selector: (settings: SettingsData) => T,
  updater: (settings: SettingsData, data: T) => SettingsData,
) {
  const setting = useSettings((state) => selector(state.settings));
  const setSettings = useSettings((state) => state.setSettings);

  const [snapshot, setSnapshot] = useState(setting);
  const snapshotRef = useRef(setting);

  useEffect(() => {
    setSnapshot(setting);
    snapshotRef.current = setting;
  }, [setting]);

  const onValueChange = (value: T) => {
    snapshotRef.current = value;
    setSnapshot(value);
  };

  const commit = () => {
    const current = useSettings.getState().settings;
    setSettings(updater(current, snapshotRef.current));
  };

  return { value: snapshot, onValueChange, onBlur: commit };
}
