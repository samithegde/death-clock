import { describe, expect, it } from "vitest";
import { parseClockSettings, serializeClockSettings } from "../lib/clock-settings";

describe("saved clock settings", () => {
  it("round-trips the birthday and estimate details", () => {
    const saved = {
      birthday: new Date(1992, 1, 29),
      country: "CA",
      gender: "woman" as const,
      lifespan: 84,
    };

    expect(parseClockSettings(serializeClockSettings(saved))).toEqual(saved);
  });

  it("rejects malformed or impossible saved birthdays", () => {
    expect(() => parseClockSettings("{")).toThrow("unreadable");
    expect(() => parseClockSettings(JSON.stringify({
      version: 1,
      birthday: "1991-02-29",
      country: "CA",
      gender: "woman",
      lifespan: 84,
    }))).toThrow("birthday is invalid");
  });
});
