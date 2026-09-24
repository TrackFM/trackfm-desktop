import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getHours, intervalToDuration } from "date-fns";
import { GetUrl } from "@services/internal/services/player";
import type { GetAlbumsRow } from "@services/db/generated";
import type { ClassValue } from "clsx";
import { usePlayer } from "@/stores/player";

export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs));
}

export function greeter(name?: string): string {
  const hour = getHours(new Date());

  let greeterTxt = "Good Evening";

  if (hour < 12) greeterTxt = "Good Morning";
  else if (hour < 17) greeterTxt = "Good Afternoon";

  return name ? `${greeterTxt}, ${name}` : greeterTxt;
}

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "--:--";

  const {
    hours = 0,
    minutes = 0,
    seconds: s = 0,
  } = intervalToDuration({
    start: 0,
    end: seconds * 1000,
  });

  return `${hours > 0 ? `${hours}:` : ""}${minutes.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export async function getCover(album: GetAlbumsRow): Promise<string> {
  const playerUrl = await GetUrl();

  return album.saved_cover
    ? `${playerUrl}/image/${album.saved_cover}`
    : album.cover_url;
}

export async function getThumbnail(album: GetAlbumsRow) {
  const playerUrl = await GetUrl();

  return album.saved_thumbnail
    ? `${playerUrl}/image/${album.saved_thumbnail}`
    : album.thumbnail_url;
}

export function shuffleArray<T>(items: Array<T>): Array<T> {
  const length = items.length;
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }

  return items;
}

export function buildImageUrl(saved: string, fallback: string) {
  const playerServerUrl = usePlayer((state) => state.playerServerUrl);

  return saved ? `${playerServerUrl}/image/${saved}` : fallback;
}
