// Shopping-list state shared across screens: the Dashboard/Chat/RecipeDetail
// "Add to list" buttons write here, and the List page reads/edits it.
// Backed by the server (/api/shopping-list) so every change persists to Postgres.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { ShopItem } from "../types";

interface ShoppingListValue {
  items: ShopItem[];
  refreshItems: () => Promise<void>;
  addItem: (name: string, from?: string) => void;
  toggleItem: (id: number) => void;
  removeItem: (id: number) => void;
  clearDone: () => void;
  isOnList: (name: string) => boolean;
}

const ShoppingListContext = createContext<ShoppingListValue | null>(null);

// Server rows use { added_for, checked }; the UI type uses { from, done }.
type ServerItem = { id: number; name: string; added_for: string; checked: boolean };
const toShopItem = (r: ServerItem): ShopItem => ({
  id: r.id,
  name: r.name,
  from: r.added_for ?? "",
  done: r.checked,
});

export function ShoppingListProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ShopItem[]>([]);

  const refreshItems = useCallback(async () => {
    try {
      const response = await fetch("/api/shopping-list");
      if (!response.ok) return;
      const rows: ServerItem[] = await response.json();
      setItems(rows.map(toShopItem));
    } catch {
      // Leave the current list in place if the refresh fails.
    }
  }, []);

  // Load the persisted list once on mount.
  useEffect(() => {
    void refreshItems();
  }, [refreshItems]);

  const isOnList = useCallback(
    (name: string) => items.some((s) => s.name.toLowerCase() === name.toLowerCase()),
    [items],
  );

  const addItem = useCallback(
    (name: string, from = "") => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (items.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return;
      fetch("/api/shopping-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, added_for: from }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((row: ServerItem | null) => {
          if (!row) return;
          setItems((prev) =>
            prev.some((s) => s.id === row.id) ? prev : [...prev, toShopItem(row)],
          );
        })
        .catch(() => {});
    },
    [items],
  );

  const toggleItem = useCallback(
    (id: number) => {
      const current = items.find((s) => s.id === id);
      if (!current) return;
      const next = !current.done;
      // Optimistic update, reconciled with the server response.
      setItems((prev) => prev.map((s) => (s.id === id ? { ...s, done: next } : s)));
      fetch(`/api/shopping-list/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checked: next }),
      }).catch(() => {});
    },
    [items],
  );

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((s) => s.id !== id));
    fetch(`/api/shopping-list/${id}`, { method: "DELETE" }).catch(() => {});
  }, []);

  const clearDone = useCallback(() => {
    setItems((prev) => prev.filter((s) => !s.done));
    fetch("/api/shopping-list/clear-checked", { method: "POST" }).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ items, refreshItems, addItem, toggleItem, removeItem, clearDone, isOnList }),
    [items, refreshItems, addItem, toggleItem, removeItem, clearDone, isOnList],
  );

  return <ShoppingListContext.Provider value={value}>{children}</ShoppingListContext.Provider>;
}

export function useShoppingList(): ShoppingListValue {
  const ctx = useContext(ShoppingListContext);
  if (!ctx) throw new Error("useShoppingList must be used within a ShoppingListProvider");
  return ctx;
}
