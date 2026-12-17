import { localDateISO } from "@/lib/format";
import type { Attachment, PhotoStage } from "@/lib/data/types";

export const PHOTO_STAGE_LABEL: Record<PhotoStage, string> = {
  before: "Before",
  in_progress: "In progress",
  after: "After",
};

const STAGE_ORDER: Record<PhotoStage, number> = {
  before: 0,
  in_progress: 1,
  after: 2,
};

/**
 * The date a photo is filed under: the day it was taken if we know it,
 * otherwise the day it was uploaded.
 */
export function photoDate(photo: Attachment): string {
  return photo.takenOn ?? localDateISO(new Date(photo.uploadedAt));
}

export interface PhotoDay<T extends Attachment = Attachment> {
  date: string;
  photos: T[];
}

/**
 * Groups photos by day, oldest day first so the work reads as it happened.
 * Within a day, before shots come ahead of in-progress and after shots.
 */
export function groupPhotosByDay<T extends Attachment>(photos: T[]): PhotoDay<T>[] {
  const byDate = new Map<string, T[]>();
  for (const photo of photos) {
    const date = photoDate(photo);
    const day = byDate.get(date);
    if (day) day.push(photo);
    else byDate.set(date, [photo]);
  }

  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayPhotos]) => ({
      date,
      photos: dayPhotos.sort(
        (a, b) =>
          stageRank(a) - stageRank(b) || a.uploadedAt.localeCompare(b.uploadedAt)
      ),
    }));
}

function stageRank(photo: Attachment): number {
  return photo.photoStage ? STAGE_ORDER[photo.photoStage] : 1;
}

export interface BeforeAfterPair<T extends Attachment = Attachment> {
  before: T;
  after: T;
}

/**
 * Matches each "after" photo with the "before" photo it was paired with,
 * newest after photo first. Pairs whose before photo isn't in the list
 * (e.g. it was deleted) are skipped.
 */
export function buildBeforeAfterPairs<T extends Attachment>(
  photos: T[]
): BeforeAfterPair<T>[] {
  const byId = new Map(photos.map((p) => [p.id, p]));
  const pairs: BeforeAfterPair<T>[] = [];

  for (const after of photos) {
    if (after.photoStage !== "after" || !after.beforePhotoId) continue;
    const before = byId.get(after.beforePhotoId);
    if (before) pairs.push({ before, after });
  }

  return pairs.sort((a, b) => photoDate(b.after).localeCompare(photoDate(a.after)));
}
