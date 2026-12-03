import {createContext, useCallback, useContext, useEffect, useMemo, useState} from "react";
import type {ReactNode} from "react";

interface PantryValue {
  items: string[];
  loading: boolean;
  addItem: (item: string) => Promise<void>;
  removeItem: (item: string) => Promise<void>;
  refreshItems: () => Promise<void>;
}

const PantryContext = createContext<PantryValue | null>(null);

export function PantryProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Grab the saved pantry items from the backend so the UI has the latest list
  const refreshItems = useCallback(async () => {
    try {
      const resp = await fetch("/api/pantry");
      if (!resp.ok) {
        setItems([]);
        return;
      }

      const data = await resp.json();
      setItems(data.ingredients ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the pantry items as soon as the component mounts
  useEffect(() => {
    void refreshItems();
  }, [refreshItems]);

  // Send a new ingredient to the backend and update our state with whatever comes back
  const addItem = useCallback(async (item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return; // dont bother sending empty strings

    try {
      const resp = await fetch("/api/pantry", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({item: trimmed}),
      });

      if (!resp.ok) return;
      const data = await resp.json();
      setItems(data.ingredients ?? []);
    } catch (error) {
      console.error("Failed to add pantry item:", error);
    }
  }, []);

  // Remove the item from the UI right away and tell the backend to delete it too
  const removeItem = useCallback(async (item: string) => {
    setItems((current) => current.filter((value) => value !== item));

    try {
      const resp = await fetch(`/api/pantry/${encodeURIComponent(item)}`, {
        method: "DELETE",
      });

      if (!resp.ok) return;
      const data = await resp.json();
      setItems(data.ingredients ?? []);
    } catch (error) {
      console.error("Failed to remove pantry item:", error);
    }
  }, []);

  const value = useMemo(
    () => ({items, loading, addItem, removeItem, refreshItems}),
    [items, loading, addItem, removeItem, refreshItems],
  );

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export function usePantry(): PantryValue {
  const context = useContext(PantryContext);
  if (!context) throw new Error("usePantry has to be used inside a PantryProvider!!");
  return context;
}
