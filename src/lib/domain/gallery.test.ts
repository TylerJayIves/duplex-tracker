import { describe, it, expect } from "vitest";
import type { Attachment } from "@/lib/data/types";
import { buildBeforeAfterPairs, groupPhotosByDay, photoDate } from "./gallery";

function makePhoto(overrides: Partial<Attachment> = {}): Attachment {
  return {
    id: "photo-1",
    relatedType: "project",
    relatedId: "project-1",
    fileUrl: "project/project-1/photo.jpg",
    caption: null,
    uploadedById: "user-1",
    uploadedAt: "2026-10-15T17:00:00Z",
    photoStage: "in_progress",
    takenOn: null,
    beforePhotoId: null,
    ...overrides,
  };
}

describe("photoDate", () => {
  it("uses the date the photo was taken when there is one", () => {
    const photo = makePhoto({ takenOn: "2026-09-01", uploadedAt: "2026-10-15T17:00:00Z" });

    expect(photoDate(photo)).toBe("2026-09-01");
  });

  it("falls back to the upload date when the taken date is missing", () => {
    expect(photoDate(makePhoto({ takenOn: null }))).toBe("2026-10-15");
  });

  it("uses the Central time date for an evening upload", () => {
    // 9pm Oct 14 in Central is already Oct 15 in UTC
    const photo = makePhoto({ takenOn: null, uploadedAt: "2026-10-15T02:00:00Z" });

    expect(photoDate(photo)).toBe("2026-10-14");
  });
});

describe("groupPhotosByDay", () => {
  it("returns no days when there are no photos", () => {
    expect(groupPhotosByDay([])).toEqual([]);
  });

  it("groups photos taken on the same day, oldest day first", () => {
    const photos = [
      makePhoto({ id: "late", takenOn: "2026-10-03" }),
      makePhoto({ id: "early", takenOn: "2026-09-20" }),
      makePhoto({ id: "late-2", takenOn: "2026-10-03" }),
    ];

    const result = groupPhotosByDay(photos);

    expect(result.map((day) => day.date)).toEqual(["2026-09-20", "2026-10-03"]);
    expect(result[1].photos.map((p) => p.id)).toEqual(["late", "late-2"]);
  });

  it("puts before shots ahead of in-progress and after shots on the same day", () => {
    const photos = [
      makePhoto({ id: "after", photoStage: "after", takenOn: "2026-10-03" }),
      makePhoto({ id: "wip", photoStage: "in_progress", takenOn: "2026-10-03" }),
      makePhoto({ id: "before", photoStage: "before", takenOn: "2026-10-03" }),
    ];

    const [day] = groupPhotosByDay(photos);

    expect(day.photos.map((p) => p.id)).toEqual(["before", "wip", "after"]);
  });

  it("orders photos of the same stage and day by upload time", () => {
    const photos = [
      makePhoto({ id: "second", takenOn: "2026-10-03", uploadedAt: "2026-10-03T18:00:00Z" }),
      makePhoto({ id: "first", takenOn: "2026-10-03", uploadedAt: "2026-10-03T15:00:00Z" }),
    ];

    const [day] = groupPhotosByDay(photos);

    expect(day.photos.map((p) => p.id)).toEqual(["first", "second"]);
  });
});

describe("buildBeforeAfterPairs", () => {
  it("pairs an after photo with the before photo it points at", () => {
    const before = makePhoto({ id: "before", photoStage: "before" });
    const after = makePhoto({ id: "after", photoStage: "after", beforePhotoId: "before" });

    expect(buildBeforeAfterPairs([after, before])).toEqual([{ before, after }]);
  });

  it("skips after photos that aren't paired", () => {
    const photos = [makePhoto({ id: "after", photoStage: "after", beforePhotoId: null })];

    expect(buildBeforeAfterPairs(photos)).toEqual([]);
  });

  it("skips a pair whose before photo is missing", () => {
    const photos = [makePhoto({ id: "after", photoStage: "after", beforePhotoId: "gone" })];

    expect(buildBeforeAfterPairs(photos)).toEqual([]);
  });

  it("ignores a before link on a photo that isn't an after shot", () => {
    const photos = [
      makePhoto({ id: "before", photoStage: "before" }),
      makePhoto({ id: "wip", photoStage: "in_progress", beforePhotoId: "before" }),
    ];

    expect(buildBeforeAfterPairs(photos)).toEqual([]);
  });

  it("lists the newest after photo first", () => {
    const photos = [
      makePhoto({ id: "b1", photoStage: "before" }),
      makePhoto({ id: "b2", photoStage: "before" }),
      makePhoto({ id: "old", photoStage: "after", beforePhotoId: "b1", takenOn: "2026-08-01" }),
      makePhoto({ id: "new", photoStage: "after", beforePhotoId: "b2", takenOn: "2026-10-01" }),
    ];

    const result = buildBeforeAfterPairs(photos);

    expect(result.map((pair) => pair.after.id)).toEqual(["new", "old"]);
  });
});
