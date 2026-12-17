"use client";

import { InlineDisclosure } from "@/components/shared/InlineDisclosure";
import { AddPhotoForm, type BeforePhotoOption } from "./AddPhotoForm";
import type { ID } from "@/lib/data/types";

// Same reasoning as AddQuoteDisclosure -- the render-prop composition has
// to happen entirely client-side.
export function AddPhotoDisclosure({
  projectId,
  beforePhotos,
}: {
  projectId: ID;
  beforePhotos: BeforePhotoOption[];
}) {
  return (
    <InlineDisclosure triggerLabel="+ Add photo">
      {({ close }) => (
        <AddPhotoForm projectId={projectId} beforePhotos={beforePhotos} close={close} />
      )}
    </InlineDisclosure>
  );
}
