import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { OverduePill, StatusPill } from "@/components/ui/StatusPill";
import { BudgetHealthBar } from "@/components/dashboard/BudgetHealthBar";
import { formatDate } from "@/lib/format";
import { daysOverdue, overdueLabel } from "@/lib/domain/project-schedule";
import { projectColorConfig } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import type { Area, Project } from "@/lib/data/types";

export function ProjectCard({
  project,
  area,
  budget,
}: {
  project: Project;
  area: Area | undefined;
  budget: { limitCents: number; committedCents: number } | null;
}) {
  const color = projectColorConfig(project.color);
  const overdueBy = daysOverdue(project);

  return (
    <Link href={`/projects/${project.id}`}>
      <Card
        className={cn(
          "flex h-full flex-col gap-3 transition-colors hover:border-primary",
          color && ["border-l-4", color.borderLeft]
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[0.68rem] tracking-wide text-ink-soft uppercase">
              {area?.name ?? "—"}
            </p>
            <h3 className="font-heading text-lg font-semibold">
              {project.title}
            </h3>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusPill status={project.status} />
            {overdueBy !== null && <OverduePill />}
          </div>
        </div>
        <p className="line-clamp-2 text-sm text-ink-soft">
          {project.description}
        </p>
        <p
          className={cn(
            "mt-auto text-xs",
            overdueBy !== null ? "text-brick" : "text-ink-soft"
          )}
        >
          Target: {formatDate(project.targetEndDate)}
          {overdueBy !== null && ` · ${overdueLabel(overdueBy)}`}
        </p>
        {budget && (
          <BudgetHealthBar
            limitCents={budget.limitCents}
            committedCents={budget.committedCents}
            label="Project budget"
          />
        )}
      </Card>
    </Link>
  );
}
