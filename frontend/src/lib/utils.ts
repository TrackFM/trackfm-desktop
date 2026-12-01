import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getHours, intervalToDuration } from "date-fns";
import { Provider } from "@services/internal/lib/player";
import type { Track } from "@services/internal/lib/player";
import type { ClassValue } from "clsx";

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

// TODO display ms
export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "--:--";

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

export function shuffleArray<T>(items: Array<T>): Array<T> {
  const shuffled = Array.from(items);

  const length = shuffled.length;
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j] as T, shuffled[i] as T];
  }

  return shuffled;
}

export function channelsLabel(nbr: number): string {
  switch (nbr) {
    case 1:
      return "Mono";
    case 2:
      return "Stereo";
    case 6:
      return "5.1";
    case 8:
      return "7.1";
    default:
      return nbr.toString();
  }
}

export function toKbps(bps: number): string {
  return `${Math.round(bps / 1000)} kbps`;
}

type Success<T> = {
  data: T;
  error: null;
};

type Failure<TError> = {
  data: null;
  error: TError;
};

type Result<TData, TError = Error> = Success<TData> | Failure<TError>;

export async function tryCatch<TData, TError = Error>(
  promise: Promise<TData>,
  onFinally?: () => void,
): Promise<Result<TData, TError>> {
  try {
    const data = await promise;
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error as TError };
  } finally {
    onFinally?.();
  }
}

export function renewTrackServerUrl(track: Track, base: string): Track {
  if (track.source.type !== Provider.Files) return track;

  const savedImage = track.savedImage?.split("/image/")[1];

  return {
    ...track,
    savedImage: savedImage ? `${base}/image/${savedImage}` : track.savedImage,
    source: {
      ...track.source,
      url: `${base}/audio/${track.id}`,
    },
  };
}
