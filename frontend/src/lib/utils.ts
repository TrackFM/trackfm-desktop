import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getHours } from "date-fns";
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
