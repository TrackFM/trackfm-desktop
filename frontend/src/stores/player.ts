import {
  GetAlbum,
  GetUrl,
  PlayTrack,
} from "@services/internal/services/player";
import { create } from "zustand";
import type { Provider, Track } from "@services/internal/lib/player";
import { shuffleArray, tryCatch } from "@/lib/utils";

type PlaybackState = "paused" | "playing" | "ready" | "ended";

type QueueSource =
  | { type: "tracks"; tracks: Array<Track> }
  | { type: "album"; provider: Provider; id: string };

interface Player {
  playerElement: HTMLAudioElement | null;
  loaded: boolean;
  playerServerUrl?: string;
  state?: PlaybackState;
  duration?: number;
  progress?: number;
  volume: number;
  muted?: boolean;
  current?: Track;
  queue: Array<Track>;
  load: () => Promise<void>;
  setPlayerElement: (element: HTMLAudioElement | null) => void;
  play: (song?: Track) => void;
  pause: () => void;
  next: () => void;
  toggle: () => void;
  // from albumId & fetch ?
  addToQueue: (
    source: QueueSource,
    pos: "next" | "last",
    shuffle?: boolean,
    clear?: "queue" | "all",
  ) => Promise<void>;
  clearQueue: () => void;
  setVolume: (target: number) => void;
  mute: () => void;
  seek: (time: number) => void;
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
  play: (song) => {
    const { playerElement } = get();
    if (!playerElement) return;

    if (song) {
      playerElement.src = song.source.url;
      set({ current: song, progress: 0 });

      PlayTrack(song.id);

      navigator.mediaSession.metadata = new MediaMetadata({
        album: song.albumTitle,
        artist: song.artists?.map((a) => a.name).join(", "),
        title: song.title,
        artwork: [
          {
            src: song.image,
            sizes: "250x250",
            type: "image/jpeg",
          },
        ],
      });
    }

    playerElement.play();
  },
  pause: () => {
    const { playerElement } = get();
    if (!playerElement) return;
    playerElement.pause();
  },
  next: () => {
    const { playerElement, queue, play } = get();
    if (!playerElement || queue.length === 0) return;

    const [next, ...updatedQueue] = queue;

    if (!next) return;

    set({ queue: updatedQueue });
    play(next);
  },
  toggle: () => {
    const { playerElement, state, play, pause, current } = get();
    if (!playerElement || !current) return;

    if (state !== "playing") play();
    else pause();
  },
  addToQueue: async (src, pos, shuffle = false, clear) => {
    const { queue: currentQueue, current, next } = get();

    let songList: Array<Track> = [];

    if (src.type === "tracks") songList = src.tracks;
    else {
      const { data } = await tryCatch(GetAlbum(src.provider, src.id));
      if (data && data.tracks) songList = data.tracks;
    }

    if (songList.length === 0) return;

    const toAdd = shuffle ? shuffleArray(songList) : songList;
    const baseQueue = clear ? [] : currentQueue;

    const newQueue =
      pos === "next" ? [...toAdd, ...baseQueue] : [...baseQueue, ...toAdd];

    set({ queue: newQueue, current: clear === "all" ? undefined : current });

    if (!current || clear === "all") next();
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
}));
