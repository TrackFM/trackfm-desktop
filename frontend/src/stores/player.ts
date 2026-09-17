import { GetUrl } from "@services/internal/services/player";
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
  progress: number;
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
  mute: () => void;

  devPlay: (song: Song) => void;
}

export const usePlayer = create<Player>((set, get) => ({
  playerElement: null,
  loaded: false,
  volume: 50,
  progress: 0,
  queue: [],
  load: async () => {
    const url = await GetUrl();
    const vol = window.localStorage.getItem("player:volume");

    set({ playerServerUrl: url, loaded: true, volume: Number(vol) });
  },
  // add event listeners like on pause on play etc to mutate state ?
  setPlayerElement: (element) => {
    if (!element) return;
    set({ playerElement: element });
    element.onplay = () => set({ state: "playing" });
    element.onpause = () => set({ state: "paused" });
    // element.oncanplay = () => set({ state: "ready" });
    element.onvolumechange = () => set({ volume: element.volume });
    element.ontimeupdate = () => set({ progress: element.currentTime });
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
    const { playerElement, state, play, pause, current } = get();
    if (!playerElement || !current) return;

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
    console.log(vol);
    playerElement.volume = vol;
    window.localStorage.setItem("player:volume", vol.toString());
  },
  mute: () => {
    const { playerElement } = get();
    if (!playerElement) return;

    playerElement.muted = !playerElement.muted;
  },
  devPlay: async (song) => {
    const { playerElement } = get();

    if (!playerElement) return;

    playerElement.src = song.url;

    navigator.mediaSession.metadata = new MediaMetadata({
      album: song.album,
      artist: song.artist,
      title: song.name,
    });

    set({ current: song });

    try {
      await playerElement.play();
    } catch (error) {
      console.error("Playback failed:", error);
    }
  },
}));
