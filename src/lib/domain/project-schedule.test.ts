import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { daysOverdue, overdueLabel } from "./project-schedule";

describe("daysOverdue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Noon in Central time on Oct 15
    vi.setSystemTime(new Date("2026-10-15T17:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns how many days past the target the project is", () => {
    expect(daysOverdue({ status: "in_progress", targetEndDate: "2026-10-12" })).toBe(3);
  });

  it("returns null when the target is today", () => {
    expect(daysOverdue({ status: "in_progress", targetEndDate: "2026-10-15" })).toBeNull();
  });

  it("returns null when the target is in the future", () => {
    expect(daysOverdue({ status: "planned", targetEndDate: "2026-10-20" })).toBeNull();
  });

  it("returns null when there is no target date", () => {
    expect(daysOverdue({ status: "in_progress", targetEndDate: null })).toBeNull();
  });

  it("returns null for a finished project, even past its target", () => {
    expect(daysOverdue({ status: "done", targetEndDate: "2026-10-01" })).toBeNull();
  });

  it("uses Central time, not UTC, to decide what today is", () => {
    // 10pm Oct 14 in Central, but already Oct 15 in UTC
    vi.setSystemTime(new Date("2026-10-15T03:00:00Z"));

    expect(daysOverdue({ status: "in_progress", targetEndDate: "2026-10-14" })).toBeNull();
  });
});

describe("overdueLabel", () => {
  it("uses the singular for one day", () => {
    expect(overdueLabel(1)).toBe("1 day overdue");
  });

  it("uses the plural for more than one day", () => {
    expect(overdueLabel(4)).toBe("4 days overdue");
  });
});
