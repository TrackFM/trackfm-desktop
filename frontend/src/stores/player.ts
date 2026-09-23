import { GetUrl } from "@services/internal/services/player";
import { create } from "zustand";
import { shuffleArray } from "@/lib/utils";

type PlaybackState = "paused" | "playing" | "ready" | "ended";

// song meta like image url etc...
export type Song = {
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
  duration?: number;
  progress?: number;
  volume: number;
  muted?: boolean;
  load: () => Promise<void>;
  setPlayerElement: (element: HTMLAudioElement | null) => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  toggle: () => void;
  clear: () => void;
  current?: Song;
  queue: Array<Song>;
  addToQueue: (
    songs: Array<Song>,
    pos: "next" | "last",
    shuffle?: boolean,
  ) => void;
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
    const { next } = get();

    if (!element) return;
    set({ playerElement: element });
    element.onplay = () => set({ state: "playing" });
    element.onpause = () => set({ state: "paused" });
    element.onended = () => next();
    element.onvolumechange = () =>
      set({ volume: Number(element.volume.toFixed(1)) });
    element.ontimeupdate = () => set({ progress: element.currentTime });
    element.onloadedmetadata = () => set({ duration: element.duration });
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
  next: () => {
    const { playerElement, queue } = get();
    if (!playerElement || queue.length === 0) return;

    const [next, ...updatedQueue] = queue;

    if (!next) return;

    playerElement.src = next.url;
    set({ current: next, queue: updatedQueue, progress: 0 });
    playerElement.load();
    playerElement.play();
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
  addToQueue: (songs, pos, shuffle = false) => {
    const { queue, current, next } = get();

    const toAdd = shuffle ? shuffleArray(songs) : songs;

    if (queue.length !== 0) {
      if (pos === "next") set({ queue: [...toAdd, ...queue] });
      else set({ queue: [...queue, ...toAdd] });
    } else set({ queue: toAdd });

    if (!current) next();
  },
  clearQueue: () => set({ queue: [] }),
  setVolume: (vol) => {
    const { playerElement } = get();
    if (!playerElement || vol > 1 || vol < 0) return;
    playerElement.volume = Number(vol.toFixed(1));
    window.localStorage.setItem("player:volume", vol.toString());
  },
  mute: () => {
    const { playerElement } = get();
    if (!playerElement) return;

    playerElement.muted = !playerElement.muted;
    console.log(playerElement.muted);
    set({ muted: playerElement.muted });
  },
  seek: (time) => {
    const { playerElement, current } = get();
    if (!playerElement || !current) return;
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
    set({ current: song, progress: 0 });

    try {
      await playerElement.play();
    } catch (error) {
      console.error("Playback failed:", error);
    }
  },
}));
