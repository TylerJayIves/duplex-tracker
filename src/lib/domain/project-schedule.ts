import { daysUntil } from "@/lib/format";
import type { Project } from "@/lib/data/types";

/**
 * How many days a project is past its target end date, or null if it isn't
 * overdue. Finished projects and projects without a target never are, and a
 * target of today still counts as on time.
 */
export function daysOverdue(
  project: Pick<Project, "status" | "targetEndDate">,
): number | null {
  if (project.status === "done" || !project.targetEndDate) return null;
  const days = daysUntil(project.targetEndDate);
  return days < 0 ? -days : null;
}

export function overdueLabel(days: number): string {
  return `${days} day${days === 1 ? "" : "s"} overdue`;
}
