"use client";

import { useActionState, useState } from "react";
import { uploadPhotoAction } from "@/lib/actions/attachments";
import { Button } from "@/components/ui/button";
import { useCloseOnSuccess } from "@/components/shared/InlineDisclosure";
import { PHOTO_STAGE_LABEL } from "@/lib/domain/gallery";
import { todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ID, PhotoStage } from "@/lib/data/types";

const STAGES: PhotoStage[] = ["before", "in_progress", "after"];

const LABEL_CLASS = "font-mono text-[0.68rem] tracking-wide text-ink-soft uppercase";
const INPUT_CLASS =
  "w-full border border-border bg-background px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export interface BeforePhotoOption {
  id: ID;
  label: string;
}

/** Reads the date the photo was taken from its camera data, if it has any. */
async function readTakenOn(file: File): Promise<string | null> {
  try {
    const exifr = await import("exifr");
    const tags = await exifr.parse(file, ["DateTimeOriginal", "CreateDate"]);
    const taken: unknown = tags?.DateTimeOriginal ?? tags?.CreateDate;
    if (!(taken instanceof Date) || isNaN(taken.getTime())) return null;
    // Camera times have no time zone and exifr reads them as the browser's
    // local time, so the browser's calendar date is the day it was taken.
    const month = String(taken.getMonth() + 1).padStart(2, "0");
    const day = String(taken.getDate()).padStart(2, "0");
    return `${taken.getFullYear()}-${month}-${day}`;
  } catch {
    return null;
  }
}

export function AddPhotoForm({
  projectId,
  beforePhotos,
  close,
}: {
  projectId: ID;
  beforePhotos: BeforePhotoOption[];
  close: () => void;
}) {
  const boundAction = uploadPhotoAction.bind(null, projectId);
  const [state, formAction, isPending] = useActionState(boundAction, undefined);
  const [stage, setStage] = useState<PhotoStage>("in_progress");
  const [takenOn, setTakenOn] = useState(todayISO());
  const [dateHint, setDateHint] = useState<string | null>(null);

  useCloseOnSuccess(isPending, state, close);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const fromPhoto = await readTakenOn(file);
    if (fromPhoto) {
      setTakenOn(fromPhoto);
      setDateHint("Taken from the photo");
    } else {
      setTakenOn(todayISO());
      setDateHint("The photo has no date, so this is today. Change it if needed.");
    }
  }

  return (
    <form action={formAction} className="space-y-3 border border-border bg-paper-raised p-3">
      <div className="space-y-1">
        <label className={LABEL_CLASS} htmlFor="photo-file">
          Photo
        </label>
        <input
          id="photo-file"
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          required
          onChange={handleFileChange}
          className="w-full text-xs text-ink-soft file:mr-3 file:border file:border-border file:bg-background file:px-2 file:py-1 file:font-mono file:text-[0.68rem] file:tracking-wide file:uppercase"
        />
      </div>

      <fieldset className="space-y-1">
        <legend className={LABEL_CLASS}>Stage</legend>
        <div className="flex flex-wrap gap-2">
          {STAGES.map((value) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer border px-3 py-1 text-sm",
                stage === value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-ink-soft hover:text-ink"
              )}
            >
              <input
                type="radio"
                name="stage"
                value={value}
                checked={stage === value}
                onChange={() => setStage(value)}
                className="sr-only"
              />
              {PHOTO_STAGE_LABEL[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className={LABEL_CLASS} htmlFor="photo-taken-on">
            Date taken
          </label>
          <input
            id="photo-taken-on"
            type="date"
            name="takenOn"
            required
            max={todayISO()}
            value={takenOn}
            onChange={(event) => {
              setTakenOn(event.target.value);
              setDateHint(null);
            }}
            className={INPUT_CLASS}
          />
          {dateHint && <p className="text-xs text-ink-soft">{dateHint}</p>}
        </div>

        {stage === "after" && beforePhotos.length > 0 && (
          <div className="space-y-1">
            <label className={LABEL_CLASS} htmlFor="photo-before">
              Compare with before photo
            </label>
            <select id="photo-before" name="beforePhotoId" defaultValue="" className={INPUT_CLASS}>
              <option value="">Don&apos;t pair</option>
              {beforePhotos.map((photo) => (
                <option key={photo.id} value={photo.id}>
                  {photo.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <label className={LABEL_CLASS} htmlFor="photo-caption">
          Caption
        </label>
        <input
          id="photo-caption"
          type="text"
          name="caption"
          placeholder="Optional, e.g. North wall after drywall"
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Uploading…" : "Add photo"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={close}>
          Cancel
        </Button>
        {state?.error && <p className="text-xs text-brick">{state.error}</p>}
      </div>
    </form>
  );
}
