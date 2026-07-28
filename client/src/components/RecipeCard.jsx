import { useMemo, useState } from "react";
import ServingsControl from "./ServingsControl.jsx";
import IngredientSwap from "./IngredientSwap.jsx";
import StepChecklist from "./StepChecklist.jsx";

export default function RecipeCard({ recipe, onStartOver }) {
  const [servings, setServings] = useState(recipe.servings);
  const [checkedIngredients, setCheckedIngredients] = useState({});
  const [doneSteps, setDoneSteps] = useState({});

  const scale = servings / recipe.servings;

  const toggleIngredient = (id) =>
    setCheckedIngredients((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleStep = (id) =>
    setDoneSteps((prev) => ({ ...prev, [id]: !prev[id] }));

  const allStepsDone = useMemo(
    () => recipe.steps.length > 0 && recipe.steps.every((s) => doneSteps[s.id]),
    [recipe.steps, doneSteps]
  );

  return (
    <article className="recipe-card">
      <div className="recipe-card__pin" aria-hidden="true" />

      <header className="recipe-card__header">
        <div className="recipe-card__heading">
          <h2>{recipe.title}</h2>
          {recipe.description && <p className="recipe-card__description">{recipe.description}</p>}
        </div>
        <ServingsControl servings={servings} onChange={setServings} />
      </header>

      {(recipe.tags.length > 0 || recipe.totalTimeMinutes) && (
        <div className="recipe-card__meta">
          {recipe.totalTimeMinutes && <span className="meta-pill">{recipe.totalTimeMinutes} min</span>}
          {recipe.tags.map((tag) => (
            <span className="meta-pill meta-pill--tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="recipe-card__body">
        <section className="recipe-card__section">
          <h3>Ingredients</h3>
          <ul className="ingredient-list">
            {recipe.ingredients.map((ing) => (
              <IngredientSwap
                key={ing.id}
                ingredient={ing}
                scaledAmount={ing.amount === null ? null : ing.amount * scale}
                checked={Boolean(checkedIngredients[ing.id])}
                onToggle={() => toggleIngredient(ing.id)}
              />
            ))}
          </ul>
        </section>

        <section className="recipe-card__section">
          <h3>Steps</h3>
          <StepChecklist steps={recipe.steps} doneSteps={doneSteps} onToggleStep={toggleStep} />
        </section>
      </div>

      {allStepsDone && (
        <p className="recipe-card__done-banner" role="status">
          All steps checked off. Enjoy.
        </p>
      )}

      <button type="button" className="ghost-button" onClick={onStartOver}>
        Start a new recipe
      </button>
    </article>
  );
}
