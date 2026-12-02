import { describe, expect, it } from "vitest";
import { createClock, FixedClock, SystemClock, toTimestamp } from "../src/clock.js";

describe("FixedClock", () => {
  it("returns the configured instant", () => {
    expect(new FixedClock("2026-03-09T12:00:00.000Z").now().toISOString()).toBe("2026-03-09T12:00:00.000Z");
  });

  it("returns a fresh Date for each read", () => {
    const clock = new FixedClock("2026-03-09T12:00:00.000Z");
    const first = clock.now();
    first.setUTCFullYear(2000);
    expect(clock.now().toISOString()).toBe("2026-03-09T12:00:00.000Z");
  });

  it("copies a Date input instead of retaining the caller object", () => {
    const source = new Date("2026-03-09T12:00:00.000Z");
    const clock = new FixedClock(source);
    source.setUTCFullYear(2000);
    expect(clock.now().toISOString()).toBe("2026-03-09T12:00:00.000Z");
  });

  it.each(["not-a-date", "2026-13-01T12:00:00.000Z", ""]) ("rejects an invalid instant: %s", (value) => {
    expect(() => new FixedClock(value)).toThrow("ATLAS_FIXED_NOW");
  });
});

describe("clock helpers", () => {
  it("uses a fixed clock when configured", () => {
    expect(createClock("2026-01-01T00:00:00.000Z").now().toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("uses a system clock when no fixed value is supplied", () => {
    expect(createClock()).toBeInstanceOf(SystemClock);
  });

  it("serializes timestamps with milliseconds and the UTC suffix", () => {
    expect(toTimestamp(new Date("2026-01-01T00:00:00Z"))).toBe("2026-01-01T00:00:00.000Z");
  });

  it("returns a valid current timestamp from the system clock", () => {
    expect(toTimestamp(new SystemClock().now())).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});
