import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getHours, intervalToDuration } from "date-fns";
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
