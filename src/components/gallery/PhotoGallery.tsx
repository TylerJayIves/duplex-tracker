import Link from "next/link";
import { dataClient } from "@/lib/data";
import { deleteAttachmentAction } from "@/lib/actions/attachments";
import { ConfirmDeleteButton } from "@/components/shared/ConfirmDeleteButton";
import {
  PHOTO_STAGE_LABEL,
  buildBeforeAfterPairs,
  groupPhotosByDay,
  photoDate,
} from "@/lib/domain/gallery";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Attachment, PhotoStage } from "@/lib/data/types";

type GalleryPhoto = Attachment & { url: string | null };

const STAGE_CLASS: Record<PhotoStage, string> = {
  before: "bg-amber-soft text-amber",
  in_progress: "bg-paper-raised text-primary",
  after: "bg-moss-soft text-moss",
};

/**
 * Before/after comparisons first, then every photo grouped by the day it was
 * taken. Pass projectTitles to label each photo with its project (used on
 * the all-projects gallery page).
 */
export async function PhotoGallery({
  photos,
  projectTitles,
  emptyMessage = "No photos yet.",
}: {
  photos: Attachment[];
  projectTitles?: Map<string, string>;
  emptyMessage?: string;
}) {
  if (photos.length === 0) {
    return <p className="text-sm text-ink-soft">{emptyMessage}</p>;
  }

  const withUrls: GalleryPhoto[] = await Promise.all(
    photos.map(async (photo) => ({
      ...photo,
      url: await dataClient.getAttachmentUrl(photo.fileUrl),
    }))
  );

  const pairs = buildBeforeAfterPairs(withUrls);
  const days = groupPhotosByDay(withUrls);

  return (
    <div className="space-y-8">
      {pairs.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-mono text-xs tracking-wide text-ink-soft uppercase">
            Before &amp; after
          </h3>
          <div className="grid gap-4 lg:grid-cols-2">
            {pairs.map(({ before, after }) => (
              <div key={after.id} className="space-y-2 border border-border bg-card p-3">
                {projectTitles && (
                  <ProjectLabel projectId={after.relatedId} projectTitles={projectTitles} />
                )}
                <div className="grid grid-cols-2 gap-2">
                  <PhotoTile photo={before} />
                  <PhotoTile photo={after} />
                </div>
                {after.caption && <p className="text-sm text-ink">{after.caption}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-6">
        {days.map((day) => (
          <div key={day.date} className="space-y-2">
            <h3 className="border-b border-border pb-1 font-mono text-xs tracking-wide text-ink-soft uppercase">
              {formatDate(day.date)}
            </h3>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {day.photos.map((photo) => (
                <li key={photo.id} className="space-y-1">
                  <PhotoTile photo={photo} />
                  {projectTitles && (
                    <ProjectLabel projectId={photo.relatedId} projectTitles={projectTitles} />
                  )}
                  {photo.caption && (
                    <p className="line-clamp-2 text-sm text-ink">{photo.caption}</p>
                  )}
                  <ConfirmDeleteButton
                    action={deleteAttachmentAction.bind(
                      null,
                      photo.id,
                      photo.fileUrl,
                      photo.relatedId
                    )}
                    itemLabel="photo"
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}

function PhotoTile({ photo }: { photo: GalleryPhoto }) {
  const stage = photo.photoStage;

  return (
    <div className="relative aspect-[4/3] overflow-hidden border border-border bg-paper-raised">
      {photo.url ? (
        <a href={photo.url} target="_blank" rel="noreferrer" className="block h-full">
          {/* Signed URLs expire and change per render, so next/image's cache
              doesn't fit -- same reasoning as AttachmentsList. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.url}
            alt={photo.caption ?? (stage ? `${PHOTO_STAGE_LABEL[stage]} photo` : "Photo")}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </a>
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-ink-soft">
          Photo unavailable
        </div>
      )}
      {/* Labels sit on top of the photo, so their backgrounds are opaque. */}
      {stage && (
        <span
          className={cn(
            "pointer-events-none absolute top-1.5 left-1.5 px-1.5 py-0.5 font-mono text-[0.62rem] tracking-wide uppercase",
            STAGE_CLASS[stage]
          )}
        >
          {PHOTO_STAGE_LABEL[stage]}
        </span>
      )}
      {/* Stays dark in both themes so it reads on light and dark photos. */}
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 bg-black/70 px-1.5 py-0.5 font-mono text-[0.62rem] text-white">
        {formatDate(photoDate(photo))}
      </span>
    </div>
  );
}

function ProjectLabel({
  projectId,
  projectTitles,
}: {
  projectId: string;
  projectTitles: Map<string, string>;
}) {
  return (
    <Link
      href={`/projects/${projectId}`}
      className="block font-mono text-[0.68rem] tracking-wide text-ink-soft uppercase hover:text-primary"
    >
      {projectTitles.get(projectId) ?? "Unknown project"}
    </Link>
  );
}
