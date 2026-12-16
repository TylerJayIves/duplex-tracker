"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown, Minus } from "lucide-react";
import {
  dismissAttentionItemAction,
  restoreAttentionItemAction,
} from "@/lib/actions/attention";
import { cn } from "@/lib/utils";
import type { AttentionItem } from "@/lib/domain/dashboard";

const TONE_CLASSES: Record<AttentionItem["tone"], { edge: string; eyebrow: string }> = {
  brick: { edge: "border-l-brick", eyebrow: "text-brick" },
  amber: { edge: "border-l-amber", eyebrow: "text-amber" },
};

export function AttentionList({
  items,
  minimizedIds,
}: {
  items: AttentionItem[];
  minimizedIds: string[];
}) {
  // Local overrides on top of what the server says is minimized, so a card
  // moves the moment it's clicked instead of after the round trip + revalidate.
  const [overrides, setOverrides] = useState<Map<string, boolean>>(new Map());
  const [showMinimized, setShowMinimized] = useState(false);
  const [, startTransition] = useTransition();

  const serverMinimized = new Set(minimizedIds);
  const isMinimized = (id: string) => overrides.get(id) ?? serverMinimized.has(id);
  const active = items.filter((item) => !isMinimized(item.id));
  const minimized = items.filter((item) => isMinimized(item.id));

  function setMinimized(id: string, value: boolean) {
    setOverrides((prev) => new Map(prev).set(id, value));
    startTransition(async () => {
      await (value ? dismissAttentionItemAction(id) : restoreAttentionItemAction(id));
    });
  }

  return (
    <div className="space-y-3">
      {active.length === 0 ? (
        <p className="text-sm text-ink-soft">Nothing needs your attention right now.</p>
      ) : (
        active.map((item) => (
          <AttentionCard
            key={item.id}
            item={item}
            onMinimize={() => setMinimized(item.id, true)}
          />
        ))
      )}

      {minimized.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowMinimized((open) => !open)}
            aria-expanded={showMinimized}
            className="flex items-center gap-1 font-mono text-xs tracking-wide text-ink-soft uppercase hover:text-primary"
          >
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition-transform", !showMinimized && "-rotate-90")}
            />
            Minimized ({minimized.length})
          </button>

          {showMinimized && (
            <ul className="mt-2 divide-y divide-border border-t border-b border-border">
              {minimized.map((item) => (
                <MinimizedRow
                  key={item.id}
                  item={item}
                  onRestore={() => setMinimized(item.id, false)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function AttentionCard({ item, onMinimize }: { item: AttentionItem; onMinimize: () => void }) {
  const tone = TONE_CLASSES[item.tone];

  return (
    <div
      className={cn(
        "relative rounded-sm border border-border border-l-4 bg-card p-4 pr-10 shadow-md",
        tone.edge
      )}
    >
      <button
        type="button"
        onClick={onMinimize}
        aria-label="Minimize"
        title="Minimize"
        className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-raised hover:text-ink"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <p className={cn("font-mono text-[0.68rem] tracking-wide uppercase", tone.eyebrow)}>
        {item.tag}
      </p>
      <p className="mt-1 font-heading text-base font-semibold text-ink">{item.title}</p>
      <p className="mt-1 text-sm text-ink-soft">
        {item.projectId ? (
          <Link href={`/projects/${item.projectId}`} className="hover:text-primary">
            {item.meta}
          </Link>
        ) : (
          item.meta
        )}
      </p>
    </div>
  );
}

function MinimizedRow({ item, onRestore }: { item: AttentionItem; onRestore: () => void }) {
  const tone = TONE_CLASSES[item.tone];

  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <p className="min-w-0 truncate">
        <span className={cn("mr-2 font-mono text-[0.68rem] tracking-wide uppercase", tone.eyebrow)}>
          {item.tag}
        </span>
        {item.projectId ? (
          <Link href={`/projects/${item.projectId}`} className="text-ink-soft hover:text-primary">
            {item.title}
          </Link>
        ) : (
          <span className="text-ink-soft">{item.title}</span>
        )}
      </p>
      <button
        type="button"
        onClick={onRestore}
        className="shrink-0 font-mono text-xs tracking-wide text-ink-soft uppercase hover:text-primary"
      >
        Restore
      </button>
    </li>
  );
}
