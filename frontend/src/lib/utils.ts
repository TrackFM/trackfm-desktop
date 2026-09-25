import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getHours, intervalToDuration } from "date-fns";
import { GetUrl } from "@services/internal/services/player";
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

export function shuffleArray<T>(items: Array<T>): Array<T> {
  const shuffled = Array.from(items);

  const length = shuffled.length;
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j] as T, shuffled[i] as T];
  }

  return shuffled;
}
