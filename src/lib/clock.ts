import { addYears, intervalToDuration, startOfDay } from "date-fns";

export type GenderOption = "woman" | "man" | "nonbinary" | "self-described" | "undisclosed";

/** An illustrative assumption, not an individualized or medical prediction. */
export function estimatedEndDate(birthday: Date, lifespan: number): Date {
  return addYears(startOfDay(birthday), lifespan);
}

export function validBirthday(birthday: Date, now: Date): boolean {
  return Number.isFinite(birthday.getTime()) && startOfDay(birthday) <= startOfDay(now);
}

/** Use calendar months and remaining days; never display a negative countdown. */
export function clockValues(now: Date, target: Date): string[] {
  if (target <= now) return ["00", "00", "00", "00", "00"];
  const duration = intervalToDuration({ start: now, end: target });
  return [(duration.years ?? 0) * 12 + (duration.months ?? 0), duration.days ?? 0,
    duration.hours ?? 0, duration.minutes ?? 0, duration.seconds ?? 0]
    .map(value => String(value).padStart(2, "0"));
}
