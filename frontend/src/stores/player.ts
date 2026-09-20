import { GetUrl } from "@services/internal/services/player";
import { create } from "zustand";

type PlaybackState = "paused" | "playing" | "ready" | "ended";

// song meta like image url etc...
type Song = {
  img?: string;
  url: string;
  name: string;
  artist: string;
  duration: number;
  album: string;
};

interface Player {
  playerElement: HTMLAudioElement | null;
  loaded: boolean;
  playerServerUrl?: string;
  state?: PlaybackState;
  progress?: number;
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
  seek: (time: number) => void;

  devPlay: (song: Song) => void;
}

export const usePlayer = create<Player>((set, get) => ({
  playerElement: null,
  loaded: false,
  volume: 0.5,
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
    if (!playerElement || vol > 1 || vol < 0) return;
    playerElement.volume = vol;
    window.localStorage.setItem("player:volume", vol.toString());
  },
  mute: () => {
    const { playerElement } = get();
    if (!playerElement) return;

    playerElement.muted = !playerElement.muted;
  },
  seek: (time) => {
    const { playerElement, current } = get();
    if (!playerElement || !current || time > current.duration) return;
    playerElement.currentTime = time;
    set({ progress: time });
  },
  devPlay: async (song) => {
    const { playerElement } = get();

    if (!playerElement) return;

    playerElement.src = song.url;
    playerElement.load();

    navigator.mediaSession.metadata = new MediaMetadata({
      album: song.album,
      artist: song.artist,
      title: song.name,
      artwork: [
        {
          src: song.img ?? "/default.png",
          sizes: "120x120",
          type: "image/jpg",
        },
      ],
    });

    // convert to s, cause progress is in s
    set({ current: { ...song, duration: song.duration / 1000 }, progress: 0 });

    try {
      await playerElement.play();
    } catch (error) {
      console.error("Playback failed:", error);
    }
  },
}));
