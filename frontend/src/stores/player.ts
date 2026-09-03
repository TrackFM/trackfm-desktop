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
  state?: PlaybackState;
  volume: number;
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
}

export const usePlayer = create<Player>((set, get) => ({
  playerElement: null,
  volume: 50,
  queue: [],
  // add event listeners like on pause on play etc to mutate state ?
  setPlayerElement: (element) => {
    if (!element) return;
    set({ playerElement: element });
    element.onplay = () => set({ state: "playing" });
    element.onpause = () => set({ state: "paused" });
    element.oncanplay = () => set({ state: "ready" });
    element.onvolumechange = () => set({ volume: element.volume });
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
}));
