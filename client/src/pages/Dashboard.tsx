import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  canMake,
  ingredientFilters,
  ingredients,
  pantry,
  recipeFilters,
  recipes,
} from "../data/sampleData";
import RecipeCard from "../components/RecipeCard";
import { PlannerIcon, SearchIcon } from "../components/Icons";
import styles from "./Dashboard.module.css";

type Tab = "recipes" | "ingredients";

export default function Dashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("recipes");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const makeableCount = useMemo(() => recipes.filter(canMake).length, []);

  const chips = tab === "recipes" ? recipeFilters : ingredientFilters;

  const filteredRecipes = useMemo(() => {
    const q = query.toLowerCase();
    let items = recipes.filter(
      (r) => r.name.toLowerCase().includes(q) || r.ingredients.some((i) => i.toLowerCase().includes(q)),
    );
    if (filter === "Under 500 cal") items = items.filter((r) => r.cal < 500);
    else if (filter === "Can make now") items = items.filter(canMake);
    else if (filter !== "All") items = items.filter((r) => r.tags.includes(filter));
    return items;
  }, [query, filter]);

  const filteredIngredients = useMemo(() => {
    const q = query.toLowerCase();
    let items = ingredients.filter((i) => i.name.toLowerCase().includes(q));
    if (filter === "In pantry") items = items.filter((i) => i.have);
    if (filter === "Need to buy") items = items.filter((i) => !i.have);
    return items;
  }, [query, filter]);

  const count = tab === "recipes" ? filteredRecipes.length : filteredIngredients.length;
  const listTitle =
    filter === "All" ? (tab === "recipes" ? "All recipes" : "All ingredients") : filter;

  const switchTab = (next: Tab) => {
    setTab(next);
    setFilter("All");
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.topRow}>
          <div className={styles.brand}>
            <div className={styles.brandDot}>C</div> CulinaAI
          </div>
          <div className={styles.avatar}>JD</div>
        </div>
        <div className={styles.greeting}>
          <h1>What's cooking today?</h1>
          <p>Find a recipe or check your ingredients</p>
        </div>
      </header>

      <div className={styles.searchWrap}>
        <div className={styles.search}>
          <SearchIcon />
          <input
            type="text"
            placeholder="Search recipes or ingredients…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <div className={styles.num}>{recipes.length}</div>
          <div className={styles.lbl}>Recipes</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.num}>{pantry.size}</div>
          <div className={styles.lbl}>In pantry</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.num}>{makeableCount}</div>
          <div className={styles.lbl}>Can make</div>
        </div>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === "recipes" ? styles.active : ""}`}
          onClick={() => switchTab("recipes")}
        >
          Recipes
        </button>
        <button
          className={`${styles.tab} ${tab === "ingredients" ? styles.active : ""}`}
          onClick={() => switchTab("ingredients")}
        >
          Ingredients
        </button>
      </div>

      <div className={styles.chips}>
        {chips.map((f) => (
          <button
            key={f}
            className={`${styles.chip} ${f === filter ? styles.chipActive : ""}`}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <div className={styles.sectionTitle}>
        <h2>{listTitle}</h2>
        <span>
          {count} item{count === 1 ? "" : "s"}
        </span>
      </div>

      <div className={styles.list}>
        {tab === "recipes" ? (
          filteredRecipes.length > 0 ? (
            filteredRecipes.map((r) => <RecipeCard key={r.id} recipe={r} />)
          ) : (
            <div className={styles.empty}>Nothing matches — try asking the assistant!</div>
          )
        ) : filteredIngredients.length > 0 ? (
          filteredIngredients.map((i) => (
            <div key={i.name} className={styles.ing}>
              <div className={styles.ingIcon}>{i.emoji}</div>
              <div className={styles.ingInfo}>
                <h3>{i.name}</h3>
                <p>
                  {i.cal} cal per {i.unit}
                  {i.have ? ` · ${i.qty}` : ""}
                </p>
              </div>
              <span className={`${styles.badge} ${i.have ? styles.have : styles.need}`}>
                {i.have ? "In pantry" : "Need"}
              </span>
            </div>
          ))
        ) : (
          <div className={styles.empty}>Nothing matches — try asking the assistant!</div>
        )}
      </div>

      <button className={styles.plannerLink} onClick={() => navigate("/planner")}>
        <PlannerIcon size={20} />
        <span>Plan your week</span>
        <span className={styles.plannerArrow}>›</span>
      </button>
    </>
  );
}
