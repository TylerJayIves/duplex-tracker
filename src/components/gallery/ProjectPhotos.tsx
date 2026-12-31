import { dataClient } from "@/lib/data";
import { PHOTO_STAGE_LABEL, photoDate } from "@/lib/domain/gallery";
import { formatDate } from "@/lib/format";
import { AddPhotoDisclosure } from "./AddPhotoDisclosure";
import { PhotoGallery } from "./PhotoGallery";
import type { ID } from "@/lib/data/types";

export async function ProjectPhotos({ projectId }: { projectId: ID }) {
  const attachments = await dataClient.listAttachments("project", projectId);
  const photos = attachments.filter((a) => a.photoStage !== null);

  // Choices for pairing a new "after" photo, labelled so they can be told
  // apart in a dropdown without seeing the image.
  const beforePhotos = photos
    .filter((p) => p.photoStage === "before")
    .map((p) => ({
      id: p.id,
      label: `${formatDate(photoDate(p))} · ${p.caption ?? PHOTO_STAGE_LABEL.before}`,
    }));

  return (
    <div className="space-y-4">
      <AddPhotoDisclosure projectId={projectId} beforePhotos={beforePhotos} />
      <PhotoGallery photos={photos} emptyMessage="No photos yet. Add before shots before work starts." />
    </div>
  );
}
