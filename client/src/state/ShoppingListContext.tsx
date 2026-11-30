// Shopping-list state shared across screens: the Dashboard's "Add missing to list"
// button writes here, and the List page reads/edits it.
// TODO: persist to the shopping_list table through the backend instead of memory.

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { ShopItem } from "../types";

interface ShoppingListValue {
  items: ShopItem[];
  addItem: (name: string, from?: string) => void;
  toggleItem: (id: number) => void;
  removeItem: (id: number) => void;
  clearDone: () => void;
  isOnList: (name: string) => boolean;
}

const ShoppingListContext = createContext<ShoppingListValue | null>(null);

const initialItems: ShopItem[] = [
  { id: 1, name: "Milk", from: "", done: false },
  { id: 2, name: "Eggs (dozen)", from: "", done: false },
];

let nextId = 100;

export function ShoppingListProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ShopItem[]>(initialItems);

  const isOnList = useCallback(
    (name: string) => items.some((s) => s.name.toLowerCase() === name.toLowerCase()),
    [items],
  );

  const addItem = useCallback((name: string, from = "") => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setItems((prev) => {
      if (prev.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      return [...prev, { id: nextId++, name: trimmed, from, done: false }];
    });
  }, []);

  const toggleItem = useCallback((id: number) => {
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s)));
  }, []);

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const clearDone = useCallback(() => {
    setItems((prev) => prev.filter((s) => !s.done));
  }, []);

  const value = useMemo(
    () => ({ items, addItem, toggleItem, removeItem, clearDone, isOnList }),
    [items, addItem, toggleItem, removeItem, clearDone, isOnList],
  );

  return <ShoppingListContext.Provider value={value}>{children}</ShoppingListContext.Provider>;
}

export function useShoppingList(): ShoppingListValue {
  const ctx = useContext(ShoppingListContext);
  if (!ctx) throw new Error("useShoppingList must be used within a ShoppingListProvider");
  return ctx;
}
