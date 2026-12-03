// Shopping-list state shared across screens: the Dashboard/Chat/RecipeDetail
// "Add to list" buttons write here, and the List page reads/edits it.
// Backed by the server (/api/shopping-list) so every change persists to Postgres.

import {createContext, useCallback, useContext, useEffect, useMemo, useState} from "react";
import type {ReactNode} from "react";
import type {ShopItem} from "../types";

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

// Convert the backend column names ({ added_for, checked }) to what our UI expects ({ from, done })
type ServerItem = { id: number; name: string; added_for: string; checked: boolean };
const toShopItem = (r: ServerItem): ShopItem => ({
  id: r.id,
  name: r.name,
  from: r.added_for ?? "",
  done: r.checked,
});

// Small helper so we dont have to repeat fetch + error handling in every function
async function sendRequest(url: string, options?: RequestInit) {
  const resp = await fetch(url, options).catch(() => null);
  if (!resp || !resp.ok) return null;
  return resp.json().catch(() => null);
}

export function ShoppingListProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ShopItem[]>([]);

  // Fetch the saved shopping list from Postgres so the UI has the latest items
  const refreshItems = useCallback(async () => {
    const rows: ServerItem[] | null = await sendRequest("/api/shopping-list");
    if (rows) setItems(rows.map(toShopItem));
  }, []);

  // Load the saved list when the page first mounts
  useEffect(() => {
    void refreshItems();
  }, [refreshItems]);

  // Helper to check if an ingredient is already on the shopping list (case-insensitive)
  const isOnList = useCallback(
    (name: string) => items.some((s) => s.name.toLowerCase() === name.toLowerCase()),
    [items],
  );

  // Add a new item to the backend list as long as its not empty or already added
  const addItem = useCallback(
    async (name: string, from = "") => {
      const trimmed = name.trim();
      if (!trimmed) return; // dont add blank items
      if (items.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return;

      const row: ServerItem | null = await sendRequest("/api/shopping-list", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({name: trimmed, added_for: from}),
      });

      if (!row) return;
      setItems((prev) =>
        prev.some((s) => s.id === row.id) ? prev : [...prev, toShopItem(row)],
      );
    },
    [items],
  );

  // Flip the checkmark right away in the UI and update it on the server too
  const toggleItem = useCallback(
    async (id: number) => {
      const current = items.find((s) => s.id === id);
      if (!current) return;
      const next = !current.done;

      setItems((prev) => prev.map((s) => (s.id === id ? {...s, done: next} : s)));

      await sendRequest(`/api/shopping-list/${id}`, {
        method: "PATCH",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({checked: next}),
      });
    },
    [items],
  );

  // Delete an item from the UI immediately and tell the backend to remove it
  const removeItem = useCallback(async (id: number) => {
    setItems((prev) => prev.filter((s) => s.id !== id));
    await sendRequest(`/api/shopping-list/${id}`, {method: "DELETE"});
  }, []);

  // Wipe all checked-off items from the UI and backend at once
  const clearDone = useCallback(async () => {
    setItems((prev) => prev.filter((s) => !s.done));
    await sendRequest("/api/shopping-list/clear-checked", {method: "POST"});
  }, []);

  const value = useMemo(
    () => ({items, refreshItems, addItem, toggleItem, removeItem, clearDone, isOnList}),
    [items, refreshItems, addItem, toggleItem, removeItem, clearDone, isOnList],
  );

  return <ShoppingListContext.Provider value={value}>{children}</ShoppingListContext.Provider>;
}

export function useShoppingList(): ShoppingListValue {
  const ctx = useContext(ShoppingListContext);
  if (!ctx) throw new Error("useShoppingList has to be used inside a ShoppingListProvider!!");
  return ctx;
}
