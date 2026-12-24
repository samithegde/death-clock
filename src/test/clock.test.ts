import { describe, expect, it } from "vitest";
import { clockValues, estimatedEndDate, validBirthday } from "../lib/clock";

describe("illustrative lifespan countdown", () => {
  it("targets the 80th birthday", () => {
    expect(estimatedEndDate(new Date(2000, 5, 15), 80)).toEqual(new Date(2080, 5, 15));
  });
  it("shows total months then remaining days, hours, minutes and seconds", () => {
    expect(clockValues(new Date(2026, 0, 1), new Date(2027, 2, 3, 4, 5, 6)))
      .toEqual(["14", "02", "04", "05", "06"]);
  });
  it("supports more than two digits for months", () => {
    expect(clockValues(new Date(2026, 0, 1), new Date(2080, 0, 1))[0]).toBe("648");
  });
  it("stops at zero when the assumed date is reached or passed", () => {
    const target = new Date(2026, 0, 1);
    expect(clockValues(target, target)).toEqual(["00", "00", "00", "00", "00"]);
    expect(clockValues(new Date(2027, 0, 1), target)).toEqual(["00", "00", "00", "00", "00"]);
  });
  it("rejects future and invalid birthdays", () => {
    const now = new Date(2026, 0, 1);
    expect(validBirthday(new Date(2026, 0, 2), now)).toBe(false);
    expect(validBirthday(new Date(NaN), now)).toBe(false);
    expect(validBirthday(new Date(2000, 0, 1), now)).toBe(true);
  });
});
