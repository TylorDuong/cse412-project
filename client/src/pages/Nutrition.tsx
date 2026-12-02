import { useEffect, useMemo, useState } from "react";
import { ChevronDownIcon, SearchIcon } from "../components/Icons";
import styles from "./Nutrition.module.css";

// kcal per gram for each macronutrient.
const KCAL = { protein: 4, carbs: 4, fat: 9 };

type DatabaseRecipe = {
  id: number;
  title: string;
  energy_kcal_per_serving: string | null;
  protein_g_per_serving: string | null;
  carbs_g_per_serving: string | null;
  fat_g_per_serving: string | null;
  fiber_g_per_serving: string | null;
  sodium_mg_per_serving: string | null;
  image1: string | null;
};

export default function Nutrition() {


const [recipe, setRecipe] = useState<DatabaseRecipe | null>(null);
const [options, setOptions] = useState<DatabaseRecipe[]>([]);
const [servings, setServings] = useState(1);
const [open, setOpen] = useState(false);
const [search, setSearch] = useState("");
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");

useEffect(() => {
  const controller = new AbortController();

  setLoading(true);
  setError("");

  const timer = setTimeout(async () => {
    try {
      const response = await fetch(
        `/api/recipes?search=${encodeURIComponent(search)}`,
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error("Failed to load recipes");
      }

      const data: DatabaseRecipe[] = await response.json();

      setOptions(data);
      setRecipe((current) => current ?? data[0] ?? null);
    } catch {
      if (!controller.signal.aborted) {
        setError("Unable to load recipes.");
        setOptions([]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, 300);

  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [search]);


  // Per-serving macros come straight from the recipe; totals scale by servings.

const toNumber = (value: string | null | undefined) => {
  if (value == null || value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const perServing = {
  cal: toNumber(recipe?.energy_kcal_per_serving),
  protein: toNumber(recipe?.protein_g_per_serving),
  carbs: toNumber(recipe?.carbs_g_per_serving),
  fat: toNumber(recipe?.fat_g_per_serving),
  fiber: toNumber(recipe?.fiber_g_per_serving),
  sodium: toNumber(recipe?.sodium_mg_per_serving),
};

const scale = (value: number | null) =>
  value === null ? null : Number((value * servings).toFixed(2));

const total = {
  cal: scale(perServing.cal),
  protein: scale(perServing.protein),
  carbs: scale(perServing.carbs),
  fat: scale(perServing.fat),
  fiber: scale(perServing.fiber),
  sodium: scale(perServing.sodium),
};


  // Donut arcs are driven by each macro's share of calories.

const macroKcal = useMemo(() => {
  if (
    perServing.protein === null ||
    perServing.carbs === null ||
    perServing.fat === null
  ) {
    return { protein: 0, carbs: 0, fat: 0 };
  }

  const p = perServing.protein * KCAL.protein;
  const c = perServing.carbs * KCAL.carbs;
  const f = perServing.fat * KCAL.fat;
  const sum = p + c + f || 1;

  return {
    protein: p / sum,
    carbs: c / sum,
    fat: f / sum,
  };
}, [perServing.protein, perServing.carbs, perServing.fat]);

  // Donut geometry.
  const R = 54;
  const C = 2 * Math.PI * R;
  const arcs = [
    { key: "protein", frac: macroKcal.protein, color: "var(--macro-protein)" },
    { key: "carbs", frac: macroKcal.carbs, color: "var(--macro-carbs)" },
    { key: "fat", frac: macroKcal.fat, color: "var(--macro-fat)" },
  ];
  let offset = 0;

 const selectRecipe = (selected: DatabaseRecipe) => {
  setRecipe(selected);
  setServings(1);
  setOpen(false);
  setSearch("");
};

  const legend = [
    { label: "Protein", grams: perServing.protein, pct: Math.round(macroKcal.protein * 100), color: "var(--macro-protein)" },
    { label: "Carbs", grams: perServing.carbs, pct: Math.round(macroKcal.carbs * 100), color: "var(--macro-carbs)" },
    { label: "Fat", grams: perServing.fat, pct: Math.round(macroKcal.fat * 100), color: "var(--macro-fat)" },
  ];


const format = (value: number | null, unit: string) =>
  value === null ? "N/A" : `${value.toLocaleString()} ${unit}`;

const details = [
  { label: "Calories", perServing: format(perServing.cal, "kcal"), total: format(total.cal, "kcal") },
  { label: "Protein", perServing: format(perServing.protein, "g"), total: format(total.protein, "g") },
  { label: "Carbs", perServing: format(perServing.carbs, "g"), total: format(total.carbs, "g") },
  { label: "Fat", perServing: format(perServing.fat, "g"), total: format(total.fat, "g") },
  { label: "Fiber", perServing: format(perServing.fiber, "g"), total: format(total.fiber, "g") },
  { label: "Sodium", perServing: format(perServing.sodium, "mg"), total: format(total.sodium, "mg") },
];


  return (
    <>
      <header className="screen-header">
        <h1>Nutrition Calculator</h1>
        <small>Macros per serving, scaled to your batch</small>
      </header>

      <div className={styles.content}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Plan your plate</p>
          <p className={styles.subtitle}>
            Pick a recipe and set how many servings you’re making to see calories and macros update.
          </p>
        </div>

        {/* Recipe select card */}
        <div className={styles.card}>
          <div className={styles.selectArea}>
            <label className={styles.fieldLabel}>Recipe</label>
            <div className={styles.select}>
              <button className={styles.trigger} onClick={() => setOpen((o) => !o)}>
                <SearchIcon size={18} />
                <span className={styles.selectedName}>{recipe?.title ?? (loading ? "Loading recipes..." : error || "Select a recipe")}</span>
                <ChevronDownIcon size={16} className={open ? styles.chevronOpen : undefined} />
              </button>
              {open && (
                <div className={styles.dropdown}>
                  <div className={styles.searchRow}>
                    <SearchIcon size={16} />
                    <input
                      className={styles.searchInput}
                      type="text"
                      placeholder="Search recipes…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className={styles.options}>
                    {loading ? (
  <div className={styles.emptyOption}>Loading recipes...</div>
) : error ? (
  <div className={styles.emptyOption}>{error}</div>
) : options.length > 0 ? (
                      options.map((r) => (
                        <button
                          key={r.id}
                          className={styles.option}
                       onClick={() => selectRecipe(r)}
                        >
                         {r.title}
                        </button>
                      ))
                    ) : (
                      <div className={styles.emptyOption}>No recipes match.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={styles.imageWrap}>
            <div className={styles.imageEmoji}>
  {recipe?.image1 ? (
    <img
      src={recipe.image1}
      alt={recipe.title}
      style={{ width: "100%", height: "180px", objectFit: "cover" }}
    />
  ) : (
    "🍽️"
  )}
</div>
            <div className={styles.overlay}>
              <div className={styles.recipeName}>{recipe?.title ?? (loading ? "Loading recipes..." : error || "Select a recipe")}</div>
              <div className={styles.recipeDesc}>{recipe ? "Recipe from database" : ""}</div>
            </div>
          </div>

          <div className={styles.servings}>
            <div>
              <div className={styles.servingsLabel}>Servings</div>
              <div className={styles.servingsHelp}>Macros scale with the batch size.</div>
            </div>
            <div className={styles.selector}>
              <button
                className={`${styles.stepBtn} ${styles.decrease}`}
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                disabled={servings <= 1}
                aria-label="Decrease servings"
              >
                −
              </button>
              <div className={styles.servingValue}>
                <span className={styles.servingNumber}>{servings}</span>
                <span className={styles.servingUnit}>Servings</span>
              </div>
              <button
                className={`${styles.stepBtn} ${styles.increase}`}
                onClick={() => setServings((s) => Math.min(20, s + 1))}
                disabled={servings >= 20}
                aria-label="Increase servings"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Nutrition summary */}
        <div className={styles.summary}>
          <p className={styles.summaryLabel}>Total nutrition</p>
          <div className={styles.summaryTotal}>
            <span className={styles.calories}>{total.cal?.toLocaleString() ?? "N/A"}</span>
            <span className={styles.unit}>kcal</span>
          </div>
          <p className={styles.summaryServings}>
            {perServing.cal ?? "N/A"} kcal per serving · {servings} serving{servings === 1 ? "" : "s"}
          </p>

          <div className={styles.divider} />

          <div className={styles.chartWrap}>
            <div className={styles.chartGraphic}>
              <svg viewBox="0 0 128 128" className={styles.chartSvg}>
                <circle cx="64" cy="64" r={R} fill="none" stroke="var(--green-100)" strokeWidth="16" />
                {arcs.map((a) => {
                  const len = a.frac * C;
                  const dash = `${len} ${C - len}`;
                  const dashOffset = -offset;
                  offset += len;
                  return (
                    <circle
                      key={a.key}
                      cx="64"
                      cy="64"
                      r={R}
                      fill="none"
                      stroke={a.color}
                      strokeWidth="16"
                      strokeDasharray={dash}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 64 64)"
                    />
                  );
                })}
              </svg>
              <div className={styles.chartCenter}>
                <span className={styles.chartCalories}>{perServing.cal ?? "N/A"}</span>
                <span className={styles.chartUnit}>kcal / serving</span>
              </div>
            </div>
            <div className={styles.legend}>
              {legend.map((l) => (
                <div key={l.label} className={styles.legendItem}>
                  <span className={styles.legendDot} style={{ background: l.color }} />
                  <span className={styles.legendLabel}>{l.label}</span>
                  <span className={styles.legendValue}>
                   {format(l.grams, "g")} · {perServing.protein === null || perServing.carbs === null || perServing.fat === null ? "N/A" : `${l.pct}%`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.divider} />

          <div className={styles.detailsEyebrow}>Breakdown</div>
          <div className={styles.detailsGrid}>
            <div className={`${styles.detailRow} ${styles.detailHead}`}>
              <span>Nutrient</span>
              <span>Per serving</span>
              <span>Total</span>
            </div>
            {details.map((d) => (
              <div key={d.label} className={styles.detailRow}>
                <span>{d.label}</span>
                <span>{d.perServing}</span>
                <span>{d.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
