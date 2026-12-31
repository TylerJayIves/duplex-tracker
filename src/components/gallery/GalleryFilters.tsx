"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PHOTO_STAGE_LABEL } from "@/lib/domain/gallery";
import type { PhotoStage } from "@/lib/data/types";

const STAGES: PhotoStage[] = ["before", "in_progress", "after"];

// Same URL-driven approach as the projects page's FilterBar.
export function GalleryFilters({
  projects,
}: {
  projects: { id: string; title: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const project = searchParams.get("project") ?? "";
  const stage = searchParams.get("stage") ?? "";

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        value={project || "all"}
        onValueChange={(v) => setParam("project", v && v !== "all" ? v : "")}
      >
        <SelectTrigger size="sm">
          <SelectValue>
            {(v: string) =>
              v === "all"
                ? "All projects"
                : (projects.find((p) => p.id === v)?.title ?? "All projects")
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All projects</SelectItem>
          {projects.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={stage || "all"}
        onValueChange={(v) => setParam("stage", v && v !== "all" ? v : "")}
      >
        <SelectTrigger size="sm">
          <SelectValue>
            {(v: string) =>
              v === "all" ? "All stages" : (PHOTO_STAGE_LABEL[v as PhotoStage] ?? "All stages")
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All stages</SelectItem>
          {STAGES.map((s) => (
            <SelectItem key={s} value={s}>
              {PHOTO_STAGE_LABEL[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {(project || stage) && (
        <Button variant="ghost" size="sm" onClick={() => router.push(pathname)}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
