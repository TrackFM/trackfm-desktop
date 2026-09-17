import { GetUrl } from "@services/player";
import { create } from "zustand";

type PlaybackState = "paused" | "playing" | "ready" | "ended";

// song meta like image url etc...
type Song = {
  img?: string;
  url: string;
  name: string;
  artist: string;
  album: string;
  duration: number;
};

interface Player {
  playerElement: HTMLAudioElement | null;
  loaded: boolean;
  playerServerUrl?: string;
  state?: PlaybackState;
  volume: number;
  load: () => Promise<void>;
  setPlayerElement: (element: HTMLAudioElement | null) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  clear: () => void;
  current?: Song;
  queue: Array<Song>;
  addToQueue: (songs: Array<Song>, pos: "next" | "last") => void;
  clearQueue: () => void;
  setVolume: (target: number) => void;

  devPlay: (url: string) => void;
}

export const usePlayer = create<Player>((set, get) => ({
  playerElement: null,
  loaded: false,
  volume: 50,
  queue: [],
  load: async () => {
    const url = await GetUrl();
    set({ playerServerUrl: url, loaded: true });
  },
  // add event listeners like on pause on play etc to mutate state ?
  setPlayerElement: (element) => {
    if (!element) return;
    set({ playerElement: element });
    element.onplay = () => set({ state: "playing" });
    element.onpause = () => set({ state: "paused" });
    element.oncanplay = () => set({ state: "ready" });
    element.onvolumechange = () => set({ volume: element.volume });
    element.onerror = () => {
      const err = element.error;
      console.log("MediaError code:", err?.code, "message:", err?.message);
    };
  },
  play: () => {
    const { playerElement } = get();
    if (!playerElement) return;
    playerElement.play();
  },
  pause: () => {
    const { playerElement } = get();
    if (!playerElement) return;
    playerElement.pause();
  },
  toggle: () => {
    const { playerElement, state, play, pause } = get();
    if (!playerElement) return;

    if (state !== "playing") play();
    else pause();
  },
  clear: () => {
    const { playerElement, state } = get();
    if (!playerElement || state === "ended") return;
    stop();
    set({ current: undefined });
  },
  addToQueue: (songs, pos) => {
    const { queue } = get();
    if (queue.length !== 0) {
      if (pos === "next") set({ queue: [...songs, ...queue] });
      else set({ queue: [...queue, ...songs] });
    } else set({ queue: songs });
  },
  clearQueue: () => set({ queue: [] }),
  setVolume: (vol) => {
    const { playerElement } = get();
    if (!playerElement || vol > 100 || vol < 0) return;
    playerElement.volume = vol;
  },
  devPlay: async (url) => {
    const { playerElement } = get();

    if (!playerElement) return;

    playerElement.src = url;

    navigator.mediaSession.metadata = new MediaMetadata({
      album: "testalbum",
      artist: "test artist",
      title: "testtilte",
    });

    try {
      await playerElement.play();
    } catch (error) {
      console.error("Playback failed:", error);
    }
  },
}));
