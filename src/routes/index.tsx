import { createFileRoute } from "@tanstack/react-router";
import { useState, useCallback, useEffect, useRef } from "react";
import { QUOTES, type Quote } from "@/lib/quotes";
import { useFavorites, type FavoriteQuote } from "@/lib/favorites";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: QuoteGenerator,
  head: () => ({
    meta: [
      { title: "Random Quote Generator — Daily Inspiration" },
      {
        name: "description",
        content:
          "Discover 5,000+ inspiring quotes from great thinkers. Save your favorites and view them anytime.",
      },
    ],
  }),
});

function getRandomIndex(exclude: number[]): number {
  // Fast path — avoid building a big array for 5k quotes.
  const excludeSet = new Set(exclude);
  for (let i = 0; i < 20; i++) {
    const idx = Math.floor(Math.random() * QUOTES.length);
    if (!excludeSet.has(idx)) return idx;
  }
  return Math.floor(Math.random() * QUOTES.length);
}

function QuoteGenerator() {
  // Deterministic initial index to avoid SSR/client hydration mismatch.
  const [currentIndex, setCurrentIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const { favorites, isFavorite, toggle, remove, clear, hydrated } =
    useFavorites();

  // Randomize on mount (client-only) so the first paint is stable.
  useEffect(() => {
    setCurrentIndex(Math.floor(Math.random() * QUOTES.length));
  }, []);

  const currentQuote = QUOTES[currentIndex];

  const handleNewQuote = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setHistory((prev) => {
        const trimmed = prev.length >= 20 ? prev.slice(-19) : prev;
        const nextIndex = getRandomIndex([currentIndex, ...trimmed]);
        setCurrentIndex(nextIndex);
        return [...trimmed, currentIndex];
      });
      setIsTransitioning(false);
    }, 180);
  }, [isTransitioning, currentIndex]);

  const handleCopy = useCallback(
    async (q: Quote) => {
      try {
        await navigator.clipboard.writeText(`"${q.text}" — ${q.author}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        /* ignore */
      }
    },
    [],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (showFavorites) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        handleNewQuote();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggle(currentQuote);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewQuote, toggle, currentQuote, showFavorites]);

  const currentIsFav = hydrated && isFavorite(currentQuote);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-2xl">
        <header className="mb-10 flex items-center justify-between">
          <h1 className="text-sm font-medium tracking-[0.2em] uppercase text-muted-foreground">
            Random Quote Generator
          </h1>
          <button
            type="button"
            onClick={() => setShowFavorites(true)}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-paper px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-muted"
          >
            <HeartIcon filled={false} />
            Favorites
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-foreground">
              {hydrated ? favorites.length : 0}
            </span>
          </button>
        </header>

        <div
          ref={contentRef}
          className="relative rounded-2xl border border-border bg-paper p-8 shadow-sm sm:p-12"
        >
          <div
            className={`transition-all duration-200 ease-out ${
              isTransitioning
                ? "opacity-0 translate-y-2"
                : "opacity-100 translate-y-0"
            }`}
          >
            <div className="mb-8">
              <span className="mb-6 block text-5xl font-serif leading-none text-quote-accent select-none sm:text-6xl">
                &#8220;
              </span>
              <blockquote className="text-xl font-medium leading-relaxed text-foreground sm:text-2xl">
                {currentQuote.text}
              </blockquote>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <cite className="not-italic text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                {currentQuote.author}
              </cite>
              <div className="h-px flex-1 bg-border" />
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button
            onClick={handleNewQuote}
            disabled={isTransitioning}
            className="h-11 px-7 text-sm font-semibold tracking-wide uppercase"
          >
            New Quote
            <span className="ml-2 hidden text-xs font-normal opacity-60 sm:inline">
              (Space)
            </span>
          </Button>

          <Button
            variant={currentIsFav ? "default" : "outline"}
            onClick={() => toggle(currentQuote)}
            className="h-11 px-5 text-sm font-medium"
            aria-pressed={currentIsFav}
          >
            <HeartIcon filled={currentIsFav} className="mr-2" />
            {currentIsFav ? "Saved" : "Save"}
          </Button>

          <Button
            variant="outline"
            onClick={() => handleCopy(currentQuote)}
            className="h-11 px-5 text-sm font-medium"
          >
            {copied ? (
              <>
                <CheckIcon className="mr-2" />
                Copied
              </>
            ) : (
              <>
                <CopyIcon className="mr-2" />
                Copy
              </>
            )}
          </Button>
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          <span className="tabular-nums">{QUOTES.length.toLocaleString()}</span>{" "}
          quotes · Press <kbd className="rounded border border-border bg-muted px-1">Space</kbd>{" "}
          for a new one ·{" "}
          <kbd className="rounded border border-border bg-muted px-1">F</kbd> to
          favorite
        </p>
      </div>

      {showFavorites && (
        <FavoritesPanel
          favorites={favorites}
          onClose={() => setShowFavorites(false)}
          onRemove={remove}
          onClear={clear}
          onCopy={handleCopy}
        />
      )}
    </div>
  );
}

function FavoritesPanel({
  favorites,
  onClose,
  onRemove,
  onClear,
  onCopy,
}: {
  favorites: FavoriteQuote[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onCopy: (q: Quote) => void;
}) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const filtered = query.trim()
    ? favorites.filter((f) => {
        const q = query.toLowerCase();
        return (
          f.text.toLowerCase().includes(q) ||
          f.author.toLowerCase().includes(q)
        );
      })
    : favorites;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Favorites
            </h2>
            <p className="text-xs text-muted-foreground">
              {favorites.length} saved{" "}
              {favorites.length === 1 ? "quote" : "quotes"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close favorites"
          >
            <CloseIcon />
          </button>
        </div>

        {favorites.length > 0 && (
          <div className="flex items-center gap-2 border-b border-border px-6 py-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search favorites…"
              className="h-9 flex-1 rounded-md border border-border bg-paper px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
            <button
              type="button"
              onClick={() => {
                if (confirm("Remove all favorites?")) onClear();
              }}
              className="text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {favorites.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <HeartIcon filled={false} className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No favorites yet. Tap{" "}
                <span className="font-semibold text-foreground">Save</span> on a
                quote to keep it here.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No matches for “{query}”.
            </p>
          ) : (
            <ul className="space-y-3">
              {filtered.map((f) => (
                <li
                  key={f.id}
                  className="rounded-xl border border-border bg-paper p-4"
                >
                  <blockquote className="text-base leading-relaxed text-foreground">
                    “{f.text}”
                  </blockquote>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <cite className="not-italic text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {f.author}
                    </cite>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onCopy(f)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Copy quote"
                        title="Copy"
                      >
                        <CopyIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(f.id)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                        aria-label="Remove from favorites"
                        title="Remove"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function HeartIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z" />
    </svg>
  );
}
