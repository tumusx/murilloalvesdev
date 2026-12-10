"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bookmark, Check, Heart, Share2 } from "lucide-react";

const BOOKMARKS_KEY = "murilloalvesdev-bookmarks";
const CLAPS_KEY = "murilloalvesdev-claps";
const INTERACTION_EVENT = "murilloalvesdev-interactions-change";

function subscribeInteractions(callback: () => void) {
  window.addEventListener(INTERACTION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(INTERACTION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getClapsSnapshot(slug: string): number {
  try {
    const stored = JSON.parse(localStorage.getItem(CLAPS_KEY) || "{}");
    return Number(stored[slug] || 0);
  } catch {
    return 0;
  }
}

function getBookmarkedSnapshot(slug: string): boolean {
  try {
    const stored: string[] = JSON.parse(
      localStorage.getItem(BOOKMARKS_KEY) || "[]"
    );
    return stored.includes(slug);
  } catch {
    return false;
  }
}

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className="fixed top-16 left-0 z-30 h-[2.5px] w-full bg-transparent"
      aria-hidden="true"
    >
      <div
        className="h-full bg-[var(--accent)] transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

interface ArticleInteractionsProps {
  slug: string;
}

export function ArticleInteractions({ slug }: ArticleInteractionsProps) {
  const claps = useSyncExternalStore(
    subscribeInteractions,
    () => getClapsSnapshot(slug),
    () => 0
  );
  const bookmarked = useSyncExternalStore(
    subscribeInteractions,
    () => getBookmarkedSnapshot(slug),
    () => false
  );
  const [copied, setCopied] = useState(false);
  const [pulse, setPulse] = useState(false);

  const handleClap = () => {
    const next = claps + 1;
    setPulse(true);
    setTimeout(() => setPulse(false), 220);

    try {
      const stored = JSON.parse(localStorage.getItem(CLAPS_KEY) || "{}");
      stored[slug] = next;
      localStorage.setItem(CLAPS_KEY, JSON.stringify(stored));
      window.dispatchEvent(new Event(INTERACTION_EVENT));
    } catch {
      // ignore storage errors
    }
  };

  const handleBookmark = () => {
    const next = !bookmarked;
    try {
      const stored: string[] = JSON.parse(
        localStorage.getItem(BOOKMARKS_KEY) || "[]"
      );
      const updated = next
        ? Array.from(new Set([...stored, slug]))
        : stored.filter((item) => item !== slug);
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event(INTERACTION_EVENT));
    } catch {
      // ignore storage errors
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex items-center justify-between border-y border-[var(--border-subtle)] py-3 text-sm text-[var(--text-secondary)]">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleClap}
          className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 transition-all cursor-pointer ${
            claps > 0
              ? "text-[var(--accent)]"
              : "hover:text-[var(--text-primary)]"
          } ${pulse ? "scale-110" : "scale-100"}`}
          aria-label="Curtir artigo"
        >
          <Heart className={`h-4 w-4 ${claps > 0 ? "fill-current" : ""}`} />
          <span className="font-mono text-xs">{claps > 0 ? claps : "Curtir"}</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleBookmark}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
            bookmarked
              ? "text-[var(--text-primary)]"
              : "hover:text-[var(--text-primary)]"
          }`}
          aria-label={bookmarked ? "Remover dos salvos" : "Salvar artigo"}
        >
          <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />
          <span className="hidden text-xs sm:inline">
            {bookmarked ? "Salvo" : "Salvar"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors hover:text-[var(--text-primary)] cursor-pointer"
          aria-label="Copiar link"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[var(--accent)]" />
              <span className="text-xs text-[var(--accent)]">Link copiado</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              <span className="hidden text-xs sm:inline">Compartilhar</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
