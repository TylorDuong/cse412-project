// Shared data shapes. These mirror the sample mockup data today and will line up
// with the server's recipe/ingredient responses once /api is implemented.

export interface Recipe {
  id: number;
  name: string;
  emoji: string;
  time: number; // minutes
  cal: number; // kcal per serving
  protein: number; // grams per serving
  carbs: number; // grams per serving
  fat: number; // grams per serving
  servings: number; // base serving count the macros refer to
  tags: string[];
  ingredients: string[];
  description?: string;
}

export interface Ingredient {
  name: string;
  emoji: string;
  qty: string;
  cal: number; // kcal
  unit: string; // e.g. "100 g"
  have: boolean;
}

export interface ShopItem {
  id: number;
  name: string;
  from: string; // recipe this item was added for ("" if added manually)
  done: boolean;
}

export type ChatRole = "bot" | "user";

export interface ChatMessage {
  id: number;
  role: ChatRole;
  text: string;
  // Optional recipe results rendered as cards beneath a bot message.
  recipes?: Recipe[];
  // Optional "Searched: …" context pill shown above a bot message.
  searched?: string;
}
