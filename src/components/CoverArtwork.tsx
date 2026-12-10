import type { AccentTone } from "@/lib/content";

interface CoverArtworkProps {
  accent: AccentTone;
  label: string;
  compact?: boolean;
}

const palettes: Record<
  AccentTone,
  { bg: string; shape1: string; shape2: string; text: string }
> = {
  emerald: {
    bg: "from-emerald-50 to-teal-100/70 dark:from-emerald-950/60 dark:to-teal-950/30",
    shape1: "bg-emerald-500/20 dark:bg-emerald-400/20",
    shape2: "border-emerald-600/25 dark:border-emerald-400/25",
    text: "text-emerald-900/80 dark:text-emerald-200/90",
  },
  amber: {
    bg: "from-amber-50 to-orange-100/70 dark:from-amber-950/50 dark:to-orange-950/30",
    shape1: "bg-amber-500/20 dark:bg-amber-400/20",
    shape2: "border-amber-600/25 dark:border-amber-400/25",
    text: "text-amber-900/80 dark:text-amber-200/90",
  },
  indigo: {
    bg: "from-indigo-50 to-sky-100/70 dark:from-indigo-950/60 dark:to-sky-950/30",
    shape1: "bg-indigo-500/20 dark:bg-indigo-400/20",
    shape2: "border-indigo-600/25 dark:border-indigo-400/25",
    text: "text-indigo-900/80 dark:text-indigo-200/90",
  },
  slate: {
    bg: "from-zinc-100 to-stone-200/70 dark:from-zinc-900 dark:to-stone-900/80",
    shape1: "bg-zinc-500/20 dark:bg-zinc-400/15",
    shape2: "border-zinc-600/25 dark:border-zinc-400/25",
    text: "text-zinc-800/80 dark:text-zinc-200/90",
  },
  rose: {
    bg: "from-rose-50 to-pink-100/70 dark:from-rose-950/50 dark:to-pink-950/30",
    shape1: "bg-rose-500/20 dark:bg-rose-400/20",
    shape2: "border-rose-600/25 dark:border-rose-400/25",
    text: "text-rose-900/80 dark:text-rose-200/90",
  },
};

export function CoverArtwork({ accent, label, compact = false }: CoverArtworkProps) {
  const p = palettes[accent] ?? palettes.emerald;

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-gradient-to-br ${p.bg} ${
        compact ? "h-24 w-28 sm:h-28 sm:w-40 shrink-0" : "h-44 w-full"
      }`}
      aria-hidden="true"
    >
      <div
        className={`absolute -right-5 -top-5 h-20 w-20 rounded-full blur-sm ${p.shape1}`}
      />
      <div
        className={`absolute bottom-3 left-3 h-14 w-14 rounded-full border ${p.shape2}`}
      />
      <div
        className={`absolute right-4 bottom-4 h-7 w-7 rotate-12 rounded-md border ${p.shape2}`}
      />
      <div className="relative flex h-full w-full items-end p-3">
        <span
          className={`font-mono text-[10px] font-medium uppercase tracking-widest ${p.text}`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
