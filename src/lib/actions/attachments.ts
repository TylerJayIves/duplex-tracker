"use server";

import { revalidatePath } from "next/cache";
import { dataClient } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { todayISO } from "@/lib/format";
import type { AttachmentRelatedType, ID, PhotoStage } from "@/lib/data/types";
import { isDemo } from "../demo";
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];
const ALLOWED_MIME_TYPES = ["application/pdf", ...IMAGE_MIME_TYPES];

export type UploadAttachmentState = { error: string } | undefined;

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
}

// Talks to Supabase Storage directly rather than through DataClient, same
// reasoning as lib/actions/auth.ts talking to Supabase Auth directly --
// there's no meaningful "mock" for raw byte storage. The resulting row
// insert (addAttachment) stays behind the DataClient abstraction, since
// that's genuinely swappable domain data.
async function storeUpload(
  file: FormDataEntryValue | null,
  relatedType: AttachmentRelatedType,
  relatedId: ID,
  { imagesOnly = false }: { imagesOnly?: boolean } = {},
): Promise<{ path: string; userId: ID } | { error: string }> {
  const allowedTypes = imagesOnly ? IMAGE_MIME_TYPES : ALLOWED_MIME_TYPES;
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file first." };
  }
  // An empty file.type (some odd files, some mobile edge cases) would
  // otherwise silently upload as text/plain and fail the bucket's mime
  // check with a confusing error -- reject it here with a clear message.
  if (!file.type || !allowedTypes.includes(file.type)) {
    return {
      error:
        imagesOnly
          ? "Only JPEG, PNG, WebP and HEIC photos are supported."
          : "Only images and PDFs are supported right now.",
    };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { error: "That file's too big — 10MB max." };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { error: "You're not signed in." };
  }

  const path = `${relatedType}/${relatedId}/${Date.now()}-${sanitizeFileName(file.name)}`;

  const supabase = await createClient();
  const { error: uploadError } = await supabase.storage
    .from("attachments")
    .upload(path, file, { contentType: file.type });

  if (uploadError) {
    return { error: "Upload failed — try again." };
  }

  return { path, userId: user.id };
}

export async function uploadAttachmentAction(
  relatedType: AttachmentRelatedType,
  relatedId: ID,
  projectId: ID,
  _prevState: UploadAttachmentState,
  formData: FormData,
): Promise<UploadAttachmentState> {
  if (isDemo) return { error: "You are in Demo mode" };
  const caption = String(formData.get("caption") ?? "").trim() || null;

  const stored = await storeUpload(formData.get("file"), relatedType, relatedId);
  if ("error" in stored) return stored;

  await dataClient.addAttachment({
    relatedType,
    relatedId,
    fileUrl: stored.path,
    caption,
    uploadedById: stored.userId,
  });

  revalidatePath(`/projects/${projectId}`);
  return undefined;
}

const PHOTO_STAGES: PhotoStage[] = ["before", "in_progress", "after"];

export async function uploadPhotoAction(
  projectId: ID,
  _prevState: UploadAttachmentState,
  formData: FormData,
): Promise<UploadAttachmentState> {
  if (isDemo) return { error: "You are in Demo mode" };
  const caption = String(formData.get("caption") ?? "").trim() || null;
  const stage = String(formData.get("stage") ?? "") as PhotoStage;
  const takenOn = String(formData.get("takenOn") ?? "");
  const beforePhotoId = String(formData.get("beforePhotoId") ?? "") || null;

  if (!PHOTO_STAGES.includes(stage)) {
    return { error: "Pick before, in progress or after." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(takenOn)) {
    return { error: "Add the date the photo was taken." };
  }
  if (takenOn > todayISO()) {
    return { error: "The photo date can't be in the future." };
  }

  // Only an after photo can be paired, and only with a before photo from
  // the same project.
  if (beforePhotoId) {
    if (stage !== "after") {
      return { error: "Only after photos can be paired with a before photo." };
    }
    const projectPhotos = await dataClient.listAttachments("project", projectId);
    const before = projectPhotos.find((p) => p.id === beforePhotoId);
    if (!before || before.photoStage !== "before") {
      return { error: "That before photo isn't part of this project." };
    }
  }

  const stored = await storeUpload(
    formData.get("file"),
    "project",
    projectId,
    { imagesOnly: true },
  );
  if ("error" in stored) return stored;

  await dataClient.addAttachment({
    relatedType: "project",
    relatedId: projectId,
    fileUrl: stored.path,
    caption,
    uploadedById: stored.userId,
    photoStage: stage,
    takenOn,
    beforePhotoId,
  });

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/gallery");
  return undefined;
}

export type DeleteAttachmentState = { error: string } | undefined;

// The caller (a client component that already has the attachment in scope)
// passes fileUrl directly, so this doesn't need an extra lookup.
export async function deleteAttachmentAction(
  attachmentId: ID,
  fileUrl: string,
  projectId: ID,
): Promise<DeleteAttachmentState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "You're not signed in." };
  }

  // The demo has no real file storage, so only the mock row gets deleted.
  if (!isDemo) {
    const supabase = await createClient();
    await supabase.storage.from("attachments").remove([fileUrl]);
  }

  try {
    await dataClient.deleteAttachment(attachmentId);
  } catch {
    return { error: "Couldn't delete that — try again." };
  }

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/gallery");
  return undefined;
}
