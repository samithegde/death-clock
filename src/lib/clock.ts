import { addYears, intervalToDuration, startOfDay } from "date-fns";

export type GenderOption = "woman" | "man" | "nonbinary" | "self-described" | "undisclosed";
export type ClockUnitMode = "years" | "months" | "days";

/** An illustrative assumption, not an individualized or medical prediction. */
export function estimatedEndDate(birthday: Date, lifespan: number): Date {
  return addYears(startOfDay(birthday), lifespan);
}

export function validBirthday(birthday: Date, now: Date): boolean {
  return Number.isFinite(birthday.getTime()) && startOfDay(birthday) <= startOfDay(now);
}

/** Use calendar months and remaining days; never display a negative countdown. */
export function clockValues(now: Date, target: Date, mode: ClockUnitMode = "months"): string[] {
  if (target <= now) return Array(mode === "days" ? 4 : 5).fill("00");
  const duration = intervalToDuration({ start: now, end: target });
  let values: number[];

  if (mode === "years") {
    values = [duration.years ?? 0, duration.months ?? 0, duration.days ?? 0,
      duration.hours ?? 0, duration.minutes ?? 0];
  } else if (mode === "days") {
    let secondsLeft = Math.floor((target.getTime() - now.getTime()) / 1000);
    const days = Math.floor(secondsLeft / 86400);
    secondsLeft %= 86400;
    const hours = Math.floor(secondsLeft / 3600);
    secondsLeft %= 3600;
    const minutes = Math.floor(secondsLeft / 60);
    values = [days, hours, minutes, secondsLeft % 60];
  } else {
    values = [(duration.years ?? 0) * 12 + (duration.months ?? 0), duration.days ?? 0,
      duration.hours ?? 0, duration.minutes ?? 0, duration.seconds ?? 0];
  }

  return values
    .map(value => String(value).padStart(2, "0"));
}
