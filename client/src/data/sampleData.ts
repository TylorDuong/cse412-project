// Sample data for the UI mockup. Lifted from the dashboard design.
// TODO: replace these arrays with calls to the Express server (/api/recipes,
// /api/ingredients, …) once the backend endpoints exist.

import type { Ingredient, Recipe } from "../types";

export const recipes: Recipe[] = [
  { id: 1, name: "Lemon Garlic Chicken", emoji: "🍗", time: 35, cal: 420, protein: 38, carbs: 12, fat: 22, servings: 2, tags: ["High protein", "Dinner"], ingredients: ["Chicken breast", "Garlic", "Lemon", "Olive oil"], description: "Pan-seared chicken in a bright lemon-garlic sauce." },
  { id: 2, name: "Spaghetti Bolognese", emoji: "🍝", time: 45, cal: 610, protein: 28, carbs: 72, fat: 20, servings: 4, tags: ["Dinner"], ingredients: ["Spaghetti", "Ground beef", "Tomatoes", "Onion", "Garlic"], description: "A slow-simmered classic meat sauce over spaghetti." },
  { id: 3, name: "Baked Salmon & Rice", emoji: "🐟", time: 30, cal: 480, protein: 34, carbs: 45, fat: 16, servings: 2, tags: ["High protein", "Dinner"], ingredients: ["Salmon", "Rice", "Lemon", "Olive oil"], description: "Oven-baked salmon over fluffy lemon rice." },
  { id: 4, name: "Veggie Stir Fry", emoji: "🥦", time: 20, cal: 310, protein: 11, carbs: 40, fat: 12, servings: 2, tags: ["Vegetarian", "Quick"], ingredients: ["Broccoli", "Bell pepper", "Rice", "Soy sauce", "Garlic"], description: "Crisp vegetables tossed in a savory soy glaze." },
  { id: 5, name: "Greek Yogurt Parfait", emoji: "🥣", time: 5, cal: 260, protein: 18, carbs: 32, fat: 6, servings: 1, tags: ["Breakfast", "Vegetarian", "Quick"], ingredients: ["Greek yogurt", "Berries", "Granola"], description: "Layered yogurt, berries, and crunchy granola." },
  { id: 6, name: "Beef Tacos", emoji: "🌮", time: 25, cal: 540, protein: 30, carbs: 38, fat: 28, servings: 3, tags: ["Dinner", "Quick"], ingredients: ["Ground beef", "Tortillas", "Onion", "Tomatoes"], description: "Seasoned beef in warm tortillas with fresh toppings." },
];

export const ingredients: Ingredient[] = [
  { name: "Chicken breast", emoji: "🍗", qty: "2 lb", cal: 165, unit: "100 g", have: true },
  { name: "Garlic", emoji: "🧄", qty: "1 bulb", cal: 149, unit: "100 g", have: true },
  { name: "Lemon", emoji: "🍋", qty: "3", cal: 29, unit: "100 g", have: true },
  { name: "Olive oil", emoji: "🫒", qty: "500 ml", cal: 884, unit: "100 g", have: true },
  { name: "Rice", emoji: "🍚", qty: "2 kg", cal: 130, unit: "100 g", have: true },
  { name: "Ground beef", emoji: "🥩", qty: "—", cal: 250, unit: "100 g", have: false },
  { name: "Salmon", emoji: "🐟", qty: "—", cal: 208, unit: "100 g", have: false },
  { name: "Broccoli", emoji: "🥦", qty: "1 head", cal: 34, unit: "100 g", have: true },
  { name: "Greek yogurt", emoji: "🥛", qty: "—", cal: 59, unit: "100 g", have: false },
  { name: "Tomatoes", emoji: "🍅", qty: "4", cal: 18, unit: "100 g", have: true },
];

export const recipeFilters = ["All", "High protein", "Under 500 cal", "Quick", "Vegetarian", "Can make now"];
export const ingredientFilters = ["All", "In pantry", "Need to buy"];

// Ingredient names currently in the pantry (have === true).
export const pantry = new Set(ingredients.filter((i) => i.have).map((i) => i.name));

// A recipe is "makeable" when every ingredient we track is in the pantry.
// Ingredients we don't track at all are assumed available (staples like water/salt).
export const canMake = (r: Recipe): boolean =>
  r.ingredients.every((i) => pantry.has(i) || !ingredients.some((x) => x.name === i));

// The tracked ingredients a recipe needs that aren't in the pantry.
export const missingFor = (r: Recipe): string[] =>
  r.ingredients.filter((i) => !pantry.has(i) && ingredients.some((x) => x.name === i));
