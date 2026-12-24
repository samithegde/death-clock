import { describe, expect, it } from "vitest";
import { clockValues } from "../lib/clock";

describe("local clock", () => {
  it("shows month, day, hours, minutes, seconds in that order", () => {
    expect(clockValues(new Date(2026, 11, 24, 23, 5, 9))).toEqual(["12", "24", "23", "05", "09"]);
  });
  it("uses 24-hour time and rolls into the new calendar year", () => {
    expect(clockValues(new Date(2027, 0, 1, 0, 0, 0))).toEqual(["01", "01", "00", "00", "00"]);
  });
});