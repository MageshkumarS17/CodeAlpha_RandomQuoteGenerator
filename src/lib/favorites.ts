import { useCallback, useEffect, useState } from "react";
import { type Quote, quoteId } from "./quotes";

const STORAGE_KEY = "rqg:favorites:v1";

export interface FavoriteQuote extends Quote {
  id: string;
  savedAt: number;
}

function read(): FavoriteQuote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items: FavoriteQuote[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteQuote[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setFavorites(read());
    setHydrated(true);
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) setFavorites(read());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const isFavorite = useCallback(
    (q: Quote) => {
      const id = quoteId(q);
      return favorites.some((f) => f.id === id);
    },
    [favorites],
  );

  const toggle = useCallback((q: Quote) => {
    const id = quoteId(q);
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === id);
      const next = exists
        ? prev.filter((f) => f.id !== id)
        : [{ id, text: q.text, author: q.author, savedAt: Date.now() }, ...prev];
      write(next);
      return next;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.filter((f) => f.id !== id);
      write(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setFavorites([]);
    write([]);
  }, []);

  return { favorites, isFavorite, toggle, remove, clear, hydrated };
}
