import { useMemo, useState } from "react";
import { recipes } from "../data/sampleData";
import { ChevronDownIcon, SearchIcon } from "../components/Icons";
import styles from "./Nutrition.module.css";

// kcal per gram for each macronutrient.
const KCAL = { protein: 4, carbs: 4, fat: 9 };

export default function Nutrition() {
  const [recipeId, setRecipeId] = useState(recipes[0].id);
  const [servings, setServings] = useState(recipes[0].servings);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const recipe = recipes.find((r) => r.id === recipeId) ?? recipes[0];

  const options = recipes.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));

  // Per-serving macros come straight from the recipe; totals scale by servings.
  const perServing = { cal: recipe.cal, protein: recipe.protein, carbs: recipe.carbs, fat: recipe.fat };
  const total = {
    cal: perServing.cal * servings,
    protein: perServing.protein * servings,
    carbs: perServing.carbs * servings,
    fat: perServing.fat * servings,
  };

  // Donut arcs are driven by each macro's share of calories.
  const macroKcal = useMemo(() => {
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

  const selectRecipe = (id: number, baseServings: number) => {
    setRecipeId(id);
    setServings(baseServings);
    setOpen(false);
    setSearch("");
  };

  const legend = [
    { label: "Protein", grams: perServing.protein, pct: Math.round(macroKcal.protein * 100), color: "var(--macro-protein)" },
    { label: "Carbs", grams: perServing.carbs, pct: Math.round(macroKcal.carbs * 100), color: "var(--macro-carbs)" },
    { label: "Fat", grams: perServing.fat, pct: Math.round(macroKcal.fat * 100), color: "var(--macro-fat)" },
  ];

  const details = [
    { label: "Calories", perServing: `${perServing.cal} kcal`, total: `${total.cal} kcal` },
    { label: "Protein", perServing: `${perServing.protein} g`, total: `${total.protein} g` },
    { label: "Carbs", perServing: `${perServing.carbs} g`, total: `${total.carbs} g` },
    { label: "Fat", perServing: `${perServing.fat} g`, total: `${total.fat} g` },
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
                <span className={styles.selectedName}>{recipe.name}</span>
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
                    {options.length > 0 ? (
                      options.map((r) => (
                        <button
                          key={r.id}
                          className={styles.option}
                          onClick={() => selectRecipe(r.id, r.servings)}
                        >
                          {r.emoji} {r.name}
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
            <div className={styles.imageEmoji}>{recipe.emoji}</div>
            <div className={styles.overlay}>
              <div className={styles.recipeName}>{recipe.name}</div>
              <div className={styles.recipeDesc}>{recipe.description}</div>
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
            <span className={styles.calories}>{total.cal.toLocaleString()}</span>
            <span className={styles.unit}>kcal</span>
          </div>
          <p className={styles.summaryServings}>
            {perServing.cal} kcal per serving · {servings} serving{servings === 1 ? "" : "s"}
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
                <span className={styles.chartCalories}>{perServing.cal}</span>
                <span className={styles.chartUnit}>kcal / serving</span>
              </div>
            </div>
            <div className={styles.legend}>
              {legend.map((l) => (
                <div key={l.label} className={styles.legendItem}>
                  <span className={styles.legendDot} style={{ background: l.color }} />
                  <span className={styles.legendLabel}>{l.label}</span>
                  <span className={styles.legendValue}>
                    {l.grams} g · {l.pct}%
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
