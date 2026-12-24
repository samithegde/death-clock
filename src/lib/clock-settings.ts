import type { GenderOption } from "./clock";

export const CLOCK_SETTINGS_KEY = "death-clock-settings";

export type SavedClockSettings = {
  birthday: Date;
  country: string;
  gender: GenderOption;
  lifespan: number;
};

const genderOptions: GenderOption[] = ["woman", "man", "nonbinary", "self-described", "undisclosed"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGenderOption(value: unknown): value is GenderOption {
  return genderOptions.some(option => option === value);
}

export function serializeClockSettings(settings: SavedClockSettings): string {
  const birthday = settings.birthday;
  const date = `${birthday.getFullYear()}-${String(birthday.getMonth() + 1).padStart(2, "0")}-${String(birthday.getDate()).padStart(2, "0")}`;

  return JSON.stringify({
    version: 1,
    birthday: date,
    country: settings.country,
    gender: settings.gender,
    lifespan: settings.lifespan,
  });
}

export function parseClockSettings(serialized: string | null): SavedClockSettings | null {
  if (serialized === null) return null;

  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new Error("Saved clock settings are unreadable.");
  }

  if (!isRecord(value)) {
    throw new Error("Saved clock settings are invalid.");
  }

  const saved = value;
  if (saved["version"] !== 1 || typeof saved["birthday"] !== "string" ||
    typeof saved["country"] !== "string" || !saved["country"] ||
    !isGenderOption(saved["gender"]) ||
    typeof saved["lifespan"] !== "number" || !Number.isFinite(saved["lifespan"]) || saved["lifespan"] <= 0) {
    throw new Error("Saved clock settings are invalid.");
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(saved["birthday"]);
  if (!match) throw new Error("Saved birthday is invalid.");

  const [, year, month, day] = match;
  const birthday = new Date(Number(year), Number(month) - 1, Number(day));
  if (birthday.getFullYear() !== Number(year) ||
    birthday.getMonth() !== Number(month) - 1 ||
    birthday.getDate() !== Number(day)) {
    throw new Error("Saved birthday is invalid.");
  }

  return {
    birthday,
    country: saved["country"],
    gender: saved["gender"],
    lifespan: saved["lifespan"],
  };
}
