import {
  GetAlbum,
  GetUrl,
  PlayTrack,
} from "@services/internal/services/player";
import { create } from "zustand";
import { Events } from "@wailsio/runtime";
import { differenceInMilliseconds } from "date-fns";
import { Provider } from "@services/internal/lib/player";
import type { Source, Track } from "@services/internal/lib/player";
import type { StoreApi } from "zustand";
import { shuffleArray, tryCatch } from "@/lib/utils";

type PlaybackState = "paused" | "playing" | "ready" | "ended" | "loading";

type QueueSource =
  | { type: "tracks"; tracks: Array<Track> }
  | { type: "album"; source: Source; id: string };

interface Player {
  playerElement: HTMLAudioElement | null;
  playerServerUrl?: string;

  jellyfin: {
    lastJellyfinProgressReport: Date;
    sessionId: string;
  };

  state?: PlaybackState;
  duration?: number;
  progress?: number;
  volume: number;
  muted?: boolean;
  current?: Track;
  queue: Array<Track>;

  largeCover: boolean;

  load: () => Promise<void>;
  setPlayerElement: (element: HTMLAudioElement | null) => void;
  play: (song?: Track) => void;
  pause: () => void;
  next: () => void;
  toggle: () => void;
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

  toggleLargeCover: () => void;
}

function onloadedmetadatahandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, current, jellyfin } = get();
  if (!playerElement || !current) return;

  set({ duration: playerElement.duration });

  if (current.source.type !== Provider.Jellyfin) return;

  set({ jellyfin: { ...jellyfin, sessionId: crypto.randomUUID() } });
}

function onplayhandler(store: StoreApi<Player>) {
  const { getState: get } = store;

  const { playerElement, current, jellyfin, state } = get();
  if (!playerElement || !current) return;

  const pausedBefore = state === "paused";

  if (current.source.type !== Provider.Jellyfin) return;

  if (pausedBefore) {
    Events.Emit("player:jellyfin-progress", {
      serverId: current.source.serverId as string,
      id: current.id,
      sessionId: jellyfin.sessionId,
      progress: playerElement.currentTime,
      paused: false,
    });
  } else {
    Events.Emit("player:jellyfin-start", {
      id: current.id,
      serverId: current.source.serverId as string,
      sessionId: jellyfin.sessionId,
      progress: playerElement.currentTime,
      paused: false,
    });
  }
}

function ontimeupdatehandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, jellyfin, current, state, progress } = get();
  if (!playerElement || !current) return;

  const isPlaying =
    !playerElement.paused &&
    !playerElement.seeking &&
    progress !== undefined &&
    playerElement.currentTime > progress + 0.01;

  const playbackState = state === "loading" && isPlaying ? "playing" : state;

  set({
    progress: playerElement.currentTime,
    ...(playbackState !== state && { state: playbackState }),
  });

  if (current.source.type !== Provider.Jellyfin) return;

  const now = new Date();

  if (
    differenceInMilliseconds(now, jellyfin.lastJellyfinProgressReport) >= 10_000
  ) {
    set({
      jellyfin: {
        ...jellyfin,
        lastJellyfinProgressReport: now,
      },
    });

    Events.Emit("player:jellyfin-progress", {
      serverId: current.source.serverId as string,
      id: current.id,
      progress: playerElement.currentTime,
      sessionId: jellyfin.sessionId,
      paused: playerElement.paused,
    });
  }
}

function onpausehandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, jellyfin, current } = get();
  if (!playerElement || !current || playerElement.ended) return;

  set({ state: "paused" });

  if (current.source.type !== Provider.Jellyfin) return;

  Events.Emit("player:jellyfin-progress", {
    serverId: current.source.serverId as string,
    id: current.id,
    sessionId: jellyfin.sessionId,
    progress: playerElement.currentTime,
    paused: true,
  });
}

function onendedhandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, jellyfin, current, next } = get();
  if (!playerElement || !current) return;

  set({ state: "ended" });

  if (current.source.type === Provider.Jellyfin) {
    Events.Emit("player:jellyfin-stop", {
      serverId: current.source.serverId as string,
      id: current.id,
      sessionId: jellyfin.sessionId,
      progress: playerElement.duration,
    });
  }

  next();
}

function onplayinghandler(store: StoreApi<Player>) {
  const { setState: set, getState: get } = store;
  if (!get().current) return;

  set({ state: "playing" });
}

function onwaitinghandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, current } = get();
  if (!playerElement || !current || playerElement.paused) return;

  if (playerElement.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return;

  set({ state: "loading" });
}

export const usePlayer = create<Player>((set, get, store) => ({
  playerElement: null,

  jellyfin: {
    lastJellyfinProgressReport: new Date(),
    sessionId: "",
  },

  volume: 0.5,
  queue: [],

  largeCover: false,

  load: async () => {
    const url = await GetUrl();
    const vol = window.localStorage.getItem("player:volume") ?? 0.5;
    const largeCover =
      window.localStorage.getItem("player:largeCover") === "true";

    set({
      playerServerUrl: url,
      volume: Number(vol),
      largeCover,
    });
  },

  setPlayerElement: (element) => {
    if (!element) return;

    set({ playerElement: element });

    element.onplay = () => onplayhandler(store);
    element.onplaying = () => onplayinghandler(store);
    element.onwaiting = () => onwaitinghandler(store);
    element.onpause = () => onpausehandler(store);
    element.onended = () => onendedhandler(store);

    element.onvolumechange = () =>
      set({ volume: Number(element.volume.toFixed(1)) });

    element.ontimeupdate = () => ontimeupdatehandler(store);
    element.onloadedmetadata = () => onloadedmetadatahandler(store);

    element.oncanplay = () => {
      if (!get().current || element.paused || element.seeking) return;
      if (get().state === "loading") set({ state: "playing" });
    };

    element.onseeked = () => {
      if (!get().current) return;

      if (element.paused) {
        set({ state: "paused" });
        return;
      }

      if (element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
        set({ state: "playing" });
      }
    };
  },

  play: (song) => {
    const { playerElement } = get();
    if (!playerElement) return;

    if (song) {
      playerElement.src = song.source.url;

      set({
        current: song,
        progress: 0,
        state: "loading",
        duration: undefined,
      });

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

    playerElement.play().catch((e) => console.error(e));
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
    const { playerElement, play, pause, current } = get();
    if (!playerElement || !current) return;

    if (playerElement.paused) play();
    else pause();
  },

  addToQueue: async (src, pos, shuffle = false, clear) => {
    const { queue: currentQueue, current, next } = get();

    let songList: Array<Track> = [];

    if (src.type === "tracks") {
      songList = src.tracks;
    } else {
      const { data } = await tryCatch(
        GetAlbum(src.source.type, src.source.serverId ?? "", src.id),
      );

      if (data && data.tracks) songList = data.tracks;
    }

    if (songList.length === 0) return;

    const toAdd = shuffle ? shuffleArray(songList) : songList;
    const baseQueue = clear ? [] : currentQueue;

    const newQueue =
      pos === "next" ? [...toAdd, ...baseQueue] : [...baseQueue, ...toAdd];

    set({
      queue: newQueue,
      current: clear === "all" ? undefined : current,
    });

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
    set({ muted: playerElement.muted });
  },

  seek: (time) => {
    const { playerElement, current } = get();
    if (!playerElement || !current) return;

    playerElement.currentTime = time;
    set({ progress: time });
  },

  toggleLargeCover: () => {
    const { largeCover } = get();

    const nextState = !largeCover;

    window.localStorage.setItem("player:largeCover", nextState.toString());
    set({ largeCover: nextState });
  },
}));
