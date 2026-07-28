import { useRecipeGenerator } from "./hooks/useRecipeGenerator.js";
import IngredientInput from "./components/IngredientInput.jsx";
import RecipeCard from "./components/RecipeCard.jsx";
import LoadingState from "./components/LoadingState.jsx";
import ErrorState from "./components/ErrorState.jsx";
import EmptyState from "./components/EmptyState.jsx";

const DEV_MODE = new URLSearchParams(window.location.search).has("dev");

export default function App() {
  const { status, recipe, error, generate, retry, reset } = useRecipeGenerator();

  return (
    <div className="app">
      <header className="app__header">
        <p className="app__eyebrow">fridge&nbsp;→&nbsp;recipe</p>
        <h1>Cook something from what you&rsquo;ve already got.</h1>
      </header>

      <IngredientInput onSubmit={generate} disabled={status === "loading"} devMode={DEV_MODE} />

      <main className="app__result">
        {status === "idle" && <EmptyState />}
        {status === "loading" && <LoadingState />}
        {status === "error" && <ErrorState message={error} onRetry={retry} />}
        {status === "success" && recipe && <RecipeCard recipe={recipe} onStartOver={reset} />}
      </main>

      <footer className="app__footer">
        {/* <p>Add <code>?dev</code> to the URL to reveal buttons that simulate a bad, empty, slow, or failed model response.</p> */}
      </footer>
    </div>
  );
}
