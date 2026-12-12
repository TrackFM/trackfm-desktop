import {
  GetAlbumTracks,
  GetUrl,
  PlayTrack,
} from "@services/internal/services/player";
import { create } from "zustand";
import { Events } from "@wailsio/runtime";
import { differenceInMilliseconds } from "date-fns";
import { Provider } from "@services/internal/lib/player";
import { usePanels } from "./panels";
import type { Track } from "@services/internal/lib/player";
import type { StoreApi } from "zustand";
import { renewTrackServerUrl, shuffleArray, tryCatch } from "@/lib/utils";
import { toast } from "@/components/ui/toast";

export type lyricsType = "plain" | "synced";

type PlaybackState = "paused" | "playing" | "ready" | "ended" | "loading";

let playbackRequest = 0;

type QueueSource =
  | { type: "tracks"; tracks: Array<Track> }
  | { type: "album"; id: string; srcId: string };

interface Player {
  playerElement: HTMLAudioElement | null;
  playerServerUrl?: string;

  jellyfin: {
    lastJellyfinProgressReport: Date;
    sessionId: string;
    started: boolean;
  };

  state?: PlaybackState;
  duration?: number;
  progress?: number;
  volume: number;
  muted?: boolean;
  current?: Track;
  previousQueue: Array<Track>;
  queue: Array<Track>;

  lyrics: {
    type: lyricsType;
    timestamp: boolean;
  };
  largeCover: boolean;
  fullscreen: boolean;

  load: () => Promise<void>;
  setPlayerElement: (element: HTMLAudioElement | null) => void;
  play: (song?: Track) => void;
  pause: () => void;
  previous: () => void;
  next: (pos?: number) => void;
  toggle: () => void;
  addToQueue: (
    source: QueueSource,
    pos: "next" | "last",
    shuffle?: boolean,
    clear?: "queue" | "all",
  ) => Promise<void>;
  clearQueue: () => void;
  removeFromSource: (id: string) => void;
  setVolume: (target: number) => void;
  mute: () => void;
  seek: (time: number) => void;

  toggleLargeCover: () => void;
  toggleFullscreen: () => void;
  setLyricsType: (type: lyricsType) => void;
  setLyricsTimestamp: (show: boolean) => void;
}

function MediaNavigator(song: Track): MediaMetadata {
  return new MediaMetadata({
    album: song.albumTitle,
    artist: song.artists?.map((a) => a.name).join(", "),
    title: song.title,
    artwork: song.image
      ? [{ src: song.image, sizes: "250x250", type: "image/jpeg" }]
      : undefined,
  });
}

function saveState(get: StoreApi<Player>["getState"]) {
  const state = get();

  window.localStorage.setItem(
    "player-state",
    JSON.stringify({
      volume: state.volume,
      largeCover: state.largeCover,
      lyrics: state.lyrics,
      queue: state.queue,
      previousQueue: state.previousQueue,
      current: state.current,
      progress: state.progress,
      muted: state.muted,
      playerServerUrl: state.playerServerUrl,
    }),
  );

  Events.Emit("app:can-shutdown");
}

function isCurrentTimeBuffered(element: HTMLAudioElement) {
  const { buffered, currentTime } = element;

  for (let i = 0; i < buffered.length; i++) {
    if (currentTime >= buffered.start(i) && currentTime < buffered.end(i)) {
      return true;
    }
  }

  return false;
}

function loadTrackData(
  store: StoreApi<Player>,
  element: HTMLAudioElement,
  current: Track,
  progress?: number,
) {
  const { setState: set } = store;

  if (
    element.src === current.source.url &&
    element.readyState >= HTMLMediaElement.HAVE_METADATA
  ) {
    return;
  }

  element.preload = "metadata";
  element.src = current.source.url;
  element.load();

  set({ duration: current.duration / 1000 });

  if (progress !== undefined) {
    const applyProgress = () => {
      element.currentTime = progress;
      element.removeEventListener("loadedmetadata", applyProgress);
    };
    element.addEventListener("loadedmetadata", applyProgress);
  }
}

function onloadedmetadatahandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, current } = get();
  if (!playerElement || !current) return;

  set({ duration: playerElement.duration });
}

function onplayhandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, current, jellyfin } = get();
  if (!playerElement || !current || playerElement.paused) return;

  if (current.source.type !== Provider.Jellyfin) return;

  if (jellyfin.started) {
    Events.Emit("player:jellyfin-progress", {
      serverId: current.source.serverId as string,
      id: current.id,
      sessionId: jellyfin.sessionId,
      progress: playerElement.currentTime,
      paused: false,
    });
  } else {
    set({ jellyfin: { ...jellyfin, started: true } });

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

  const playbackState = isPlaying ? "playing" : state;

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
  if (
    !playerElement ||
    !current ||
    playerElement.ended ||
    !playerElement.paused
  ) {
    return;
  }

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

  if (current.source.type === Provider.Jellyfin && jellyfin.started) {
    Events.Emit("player:jellyfin-stop", {
      serverId: current.source.serverId as string,
      id: current.id,
      sessionId: jellyfin.sessionId,
      progress: playerElement.duration,
    });

    set({ jellyfin: { ...jellyfin, started: false } });
  }

  next();
}

function onwaitinghandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, current } = get();

  if (!playerElement || !current || playerElement.paused) return;

  if (
    playerElement.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA ||
    isCurrentTimeBuffered(playerElement)
  ) {
    return;
  }

  set({ state: "loading" });
}

function onseekinghandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement, current } = get();

  if (!playerElement || !current || playerElement.paused) return;

  if (isCurrentTimeBuffered(playerElement)) return;

  set({ state: "loading" });
}

function onplayinghandler(store: StoreApi<Player>) {
  const { setState: set, getState: get } = store;
  const { current, playerElement } = get();
  if (!current || !playerElement || playerElement.paused) return;

  set({ state: "playing" });
}

function onseekedhandler(store: StoreApi<Player>) {
  const { getState: get, setState: set } = store;

  const { playerElement } = get();

  if (!playerElement) return;

  if (playerElement.paused) {
    set({ state: "paused" });
    return;
  }

  if (
    playerElement.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA ||
    isCurrentTimeBuffered(playerElement)
  ) {
    set({ state: "playing" });
  }
}

export const usePlayer = create<Player>()((set, get, store) => ({
  playerElement: null,

  jellyfin: {
    lastJellyfinProgressReport: new Date(),
    sessionId: "",
    started: false,
  },

  volume: 0.5,
  previousQueue: [],
  queue: [],

  lyrics: {
    type: "synced",
    timestamp: false,
  },
  largeCover: false,
  fullscreen: false,

  load: async () => {
    const raw = window.localStorage.getItem("player-state");
    let stored: Partial<Player> | undefined;
    try {
      stored = raw ? (JSON.parse(raw) as Partial<Player>) : undefined;
    } catch {
      stored = undefined;
    }

    const url = await GetUrl();

    const current = stored?.current
      ? renewTrackServerUrl(stored.current, url)
      : undefined;
    const queue = (stored?.queue ?? []).map((t) => renewTrackServerUrl(t, url));
    const previousQueue = (stored?.previousQueue ?? []).map((t) =>
      renewTrackServerUrl(t, url),
    );

    Events.On("app:will-shutdown", () => saveState(get));

    set({
      ...stored,
      playerServerUrl: url,
      current,
      queue,
      previousQueue,
    });

    if (current) {
      navigator.mediaSession.metadata = MediaNavigator(current);
    }

    const { playerElement, progress } = get();
    if (playerElement && current) {
      loadTrackData(store, playerElement, current, progress);
    }
  },

  setPlayerElement: (element) => {
    if (!element) return;

    const { current, volume, muted, progress } = get();

    set({ playerElement: element });

    element.onplay = () => onplayhandler(store);
    element.onplaying = () => onplayinghandler(store);
    element.onpause = () => onpausehandler(store);
    element.onended = () => onendedhandler(store);
    element.onwaiting = () => onwaitinghandler(store);
    element.onerror = () => {
      const { current } = get();
      set({ state: "paused" });

      toast.add({
        type: "error",
        description: `Playback failed${current?.source.type === Provider.Jellyfin ? ", check jellyfin source." : ""}`,
      });
    };
    element.onvolumechange = () =>
      set({ volume: Number(element.volume.toFixed(1)) });
    element.ontimeupdate = () => ontimeupdatehandler(store);
    element.onloadedmetadata = () => onloadedmetadatahandler(store);
    element.onseeking = () => onseekinghandler(store);
    element.onseeked = () => onseekedhandler(store);

    element.volume = volume;
    element.muted = muted ? muted : false;

    if (current) loadTrackData(store, element, current, progress);
  },

  play: (song) => {
    const { playerElement, current, jellyfin } = get();
    if (!playerElement || (!song && !current)) return;

    const request = ++playbackRequest;

    if (song) {
      const previousSession = {
        current,
        sessionId: jellyfin.sessionId,
        started: jellyfin.started,
        progress: playerElement.currentTime,
      };

      const nextJellyfin = {
        ...jellyfin,
        sessionId:
          song.source.type === Provider.Jellyfin ? crypto.randomUUID() : "",
        started: false,
        lastJellyfinProgressReport: new Date(),
      };

      playerElement.pause();

      if (
        previousSession.current?.source.type === Provider.Jellyfin &&
        previousSession.started
      ) {
        Events.Emit("player:jellyfin-stop", {
          serverId: previousSession.current.source.serverId as string,
          id: previousSession.current.id,
          sessionId: previousSession.sessionId,
          progress: previousSession.progress,
        });
      }

      playerElement.removeAttribute("src");
      playerElement.load();

      set({
        current: song,
        progress: 0,
        state: "loading",
        jellyfin: nextJellyfin,
        duration: song.duration > 0 ? song.duration / 1000 : undefined,
      });

      playerElement.preload = "auto";
      playerElement.src = song.source.url;
      playerElement.load();

      if (song.source.type === Provider.Files) {
        PlayTrack(song.id);
      }

      navigator.mediaSession.metadata = MediaNavigator(song);
    } else {
      if (current?.source.type === Provider.Jellyfin && !jellyfin.sessionId) {
        set({
          jellyfin: {
            ...jellyfin,
            sessionId: crypto.randomUUID(),
            started: false,
            lastJellyfinProgressReport: new Date(),
          },
        });
      }

      set({
        state:
          playerElement.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA ||
          isCurrentTimeBuffered(playerElement)
            ? "playing"
            : "loading",
      });
    }

    playerElement.play().catch((error) => {
      if (request !== playbackRequest) return;

      set({ state: "paused" });
      console.error("Playback error:", error);
    });
  },

  pause: () => {
    const { playerElement } = get();
    if (!playerElement) return;

    ++playbackRequest;
    set({ state: "paused" });
    playerElement.pause();
  },

  previous: () => {
    const { playerElement, queue, previousQueue, play, current } = get();
    if (!playerElement) return;

    if (playerElement.currentTime > 3 || previousQueue.length === 0) {
      playerElement.currentTime = 0;
      set({ progress: 0 });
      return;
    }

    const previous = previousQueue[previousQueue.length - 1];

    set({
      previousQueue: previousQueue.slice(0, -1),
      queue: current ? [current, ...queue] : queue,
    });

    play(previous);
  },

  next: (pos = 0) => {
    const { playerElement, queue, previousQueue, play, current } = get();
    if (!playerElement || queue.length === 0) return;

    const next = queue[pos];
    if (!next) return;

    const skipped = queue.slice(0, pos);

    set({
      queue: queue.slice(pos + 1),
      previousQueue: [
        ...previousQueue,
        ...(current ? [current] : []),
        ...skipped,
      ],
    });

    play(next);
  },

  toggle: () => {
    const { playerElement, play, pause, current, state } = get();
    if (!playerElement || !current) return;

    if (state === "playing" || state === "loading") {
      pause();
    } else if (state === "ended") {
      playerElement.currentTime = 0;
      set({ progress: 0 });
      play();
    } else {
      play();
    }
  },

  addToQueue: async (src, pos, shuffle = false, clear) => {
    const openPanel = usePanels.getState().open;

    let songList: Array<Track> = [];

    if (src.type === "tracks") {
      songList = src.tracks;
    } else {
      const { data } = await tryCatch(GetAlbumTracks(src.srcId, src.id));

      if (data) songList = data;
    }

    if (songList.length === 0) return;

    const { queue: currentQueue, current, next } = get();

    const toAdd = shuffle ? shuffleArray(songList) : songList;
    const baseQueue = clear ? [] : currentQueue;

    const newQueue =
      pos === "next" ? [...toAdd, ...baseQueue] : [...baseQueue, ...toAdd];

    set({
      queue: newQueue,
      current: clear === "all" ? undefined : current,
    });

    if (!current || clear === "all") next();
    openPanel("queue");
  },

  clearQueue: () => set({ queue: [] }),

  removeFromSource: (id: string) => {
    const { queue, previousQueue, current, playerElement, next } = get();

    const removeCurrent = current?.source.id === id;

    if (playerElement && removeCurrent) {
      ++playbackRequest;
      playerElement.pause();
      playerElement.removeAttribute("src");
      playerElement.load();
    }

    const newQueue = queue.filter((t) => t.source.id !== id);

    set({
      queue: newQueue,
      previousQueue: previousQueue.filter((t) => t.source.id !== id),
      ...(removeCurrent && {
        current: undefined,
        progress: undefined,
        duration: undefined,
        state: undefined,
      }),
    });

    if (removeCurrent) {
      navigator.mediaSession.metadata = null;
      if (newQueue.length > 0) next();
    }
  },

  setVolume: (vol) => {
    const { playerElement } = get();
    if (!playerElement || vol > 1 || vol < 0) return;

    playerElement.volume = Number(vol.toFixed(1));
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
    set({ largeCover: nextState });
  },

  toggleFullscreen: () => {
    const { fullscreen } = get();

    set({ fullscreen: !fullscreen });
  },

  setLyricsType: (type) => {
    const { lyrics } = get();

    set({ lyrics: { ...lyrics, type } });
  },

  setLyricsTimestamp: (show) => {
    const { lyrics } = get();

    set({ lyrics: { ...lyrics, timestamp: show } });
  },
}));
