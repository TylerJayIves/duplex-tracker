import { dataClient } from "@/lib/data";
import { GalleryFilters } from "@/components/gallery/GalleryFilters";
import { PhotoGallery } from "@/components/gallery/PhotoGallery";

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string; stage?: string }>;
}) {
  const params = await searchParams;

  const [projects, allPhotos] = await Promise.all([
    dataClient.listProjects(),
    dataClient.listProjectPhotos(),
  ]);

  const projectTitles = new Map(projects.map((p) => [p.id, p.title]));
  const projectsWithPhotos = projects.filter((p) =>
    allPhotos.some((photo) => photo.relatedId === p.id)
  );

  const photos = allPhotos.filter(
    (photo) =>
      (!params.project || photo.relatedId === params.project) &&
      (!params.stage || photo.photoStage === params.stage)
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs tracking-wide text-primary uppercase">
          Gallery
        </p>
        <h1 className="mt-1 text-3xl font-bold">Photos</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-soft">
          Before, in-progress and after photos from every project, by the date
          they were taken. Add photos from a project&apos;s own page.
        </p>
      </div>

      <GalleryFilters
        projects={projectsWithPhotos.map((p) => ({ id: p.id, title: p.title }))}
      />

      <PhotoGallery
        photos={photos}
        projectTitles={projectTitles}
        emptyMessage={
          allPhotos.length === 0
            ? "No photos yet. Add them from a project's page."
            : "No photos match these filters."
        }
      />
    </div>
  );
}
