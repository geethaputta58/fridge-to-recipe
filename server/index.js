import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 8787;
const PROVIDER = (process.env.PROVIDER || "gemini").toLowerCase();
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const REQUEST_TIMEOUT_MS = 25_000;

// ---------------------------------------------------------------------------
// The JSON shape we require back from the model. All three providers are
// told this exact shape. We still validate on arrival, because "told to"
// and "did" are different things when it comes to LLMs.
// ---------------------------------------------------------------------------
const RECIPE_TOOL = {
  name: "return_recipe",
  description: "Return a structured recipe built from the ingredients the user has on hand.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string" },
      description: { type: "string", description: "One sentence, appetizing, no fluff." },
      servings: { type: "integer", minimum: 1, maximum: 24 },
      totalTimeMinutes: { type: "integer", minimum: 1 },
      ingredients: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            amount: { type: "number" },
            unit: { type: "string", description: "e.g. g, cup, tbsp, whole. Empty string if not applicable." },
            swap: { type: "string", description: "One realistic substitution, or empty string if none." }
          },
          required: ["name", "amount", "unit"]
        }
      },
      steps: {
        type: "array",
        items: {
          type: "object",
          properties: {
            text: { type: "string" },
            timerMinutes: { type: "integer", description: "0 if the step has no wait/cook time." }
          },
          required: ["text", "timerMinutes"]
        }
      },
      tags: { type: "array", items: { type: "string" }, description: "e.g. vegetarian, 30-minute, one-pot" }
    },
    required: ["title", "description", "servings", "totalTimeMinutes", "ingredients", "steps", "tags"]
  }
};

function buildPrompt({ ingredients, servings, dietary }) {
  return [
    `Ingredients on hand: ${ingredients}`,
    servings ? `Cook for ${servings} servings.` : "Assume 4 servings unless the ingredients suggest otherwise.",
    dietary ? `Dietary constraint: ${dietary}.` : "",
    "Use mostly what's listed. You may assume basic staples (salt, pepper, oil, water) are available.",
    "Give each ingredient a realistic swap where one exists, and leave swap as an empty string otherwise.",
    "Steps should be short, imperative, and sequential."
  ].filter(Boolean).join("\n");
}

async function withTimeout(promise, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await promise(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function callAnthropic(prompt) {
  if (!ANTHROPIC_API_KEY) throw Object.assign(new Error("Missing ANTHROPIC_API_KEY"), { code: "NO_KEY" });

  const res = await withTimeout((signal) => fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      tools: [RECIPE_TOOL],
      tool_choice: { type: "tool", name: "return_recipe" },
      messages: [{ role: "user", content: prompt }]
    })
  }), REQUEST_TIMEOUT_MS);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw Object.assign(new Error(`Anthropic API error ${res.status}: ${text}`), { code: "PROVIDER_ERROR", status: res.status });
  }

  const data = await res.json();
  const toolUse = (data.content || []).find((b) => b.type === "tool_use");
  if (!toolUse) throw Object.assign(new Error("Model did not return structured data"), { code: "NO_TOOL_USE" });
  return toolUse.input;
}

async function callOpenAI(prompt) {
  if (!OPENAI_API_KEY) throw Object.assign(new Error("Missing OPENAI_API_KEY"), { code: "NO_KEY" });

  const res = await withTimeout((signal) => fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: "Return ONLY valid JSON matching the schema you are given. No prose, no markdown fences." },
        { role: "user", content: `${prompt}\n\nSchema:\n${JSON.stringify(RECIPE_TOOL.input_schema)}` }
      ],
      response_format: { type: "json_object" }
    })
  }), REQUEST_TIMEOUT_MS);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw Object.assign(new Error(`OpenAI API error ${res.status}: ${text}`), { code: "PROVIDER_ERROR", status: res.status });
  }

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw Object.assign(new Error("Model returned no content"), { code: "EMPTY_RESPONSE" });
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("Model returned malformed JSON"), { code: "BAD_JSON" });
  }
}

async function callGemini(prompt) {
  if (!GEMINI_API_KEY) throw Object.assign(new Error("Missing GEMINI_API_KEY"), { code: "NO_KEY" });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const res = await withTimeout((signal) => fetch(url, {
    method: "POST",
    signal,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: RECIPE_TOOL.input_schema
      }
    })
  }), REQUEST_TIMEOUT_MS);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw Object.assign(new Error(`Gemini API error ${res.status}: ${text}`), { code: "PROVIDER_ERROR", status: res.status });
  }

  const data = await res.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw Object.assign(new Error("Model returned no content"), { code: "EMPTY_RESPONSE" });

  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("Model returned malformed JSON"), { code: "BAD_JSON" });
  }
}

// Light shape validation. We don't trust the provider just because we asked nicely.
function validateRecipe(obj) {
  const errors = [];
  if (!obj || typeof obj !== "object") return ["Response was not an object"];
  if (typeof obj.title !== "string" || !obj.title.trim()) errors.push("Missing title");
  if (!Array.isArray(obj.ingredients) || obj.ingredients.length === 0) errors.push("Missing ingredients list");
  if (!Array.isArray(obj.steps) || obj.steps.length === 0) errors.push("Missing steps list");
  if (obj.ingredients && Array.isArray(obj.ingredients)) {
    obj.ingredients.forEach((i, idx) => {
      if (!i || typeof i.name !== "string" || !i.name.trim()) errors.push(`Ingredient ${idx} has no name`);
    });
  }
  if (obj.steps && Array.isArray(obj.steps)) {
    obj.steps.forEach((s, idx) => {
      if (!s || typeof s.text !== "string" || !s.text.trim()) errors.push(`Step ${idx} has no text`);
    });
  }
  return errors;
}

// -------------------- demo-only failure simulation --------------------
// Lets the frontend's error/loading/retry states be demoed on command,
// without needing to coax a real model into misbehaving.
function simulatedResponse(kind, res) {
  switch (kind) {
    case "malformed":
      res.status(200).type("application/json").send('{"title": "Broken Toast", "ingredients": [ { "name": "bread" ');
      return true;
    case "empty":
      res.json({ title: "", description: "", servings: 0, totalTimeMinutes: 0, ingredients: [], steps: [], tags: [] });
      return true;
    case "error":
      res.status(500).json({ error: "Simulated provider outage" });
      return true;
    case "slow":
      setTimeout(() => res.json(FALLBACK_RECIPE), 8000);
      return true;
    default:
      return false;
  }
}

const FALLBACK_RECIPE = {
  title: "Pantry Fried Rice",
  description: "A fast, forgiving stir-fry for whatever rice and vegetables you have going soft.",
  servings: 4,
  totalTimeMinutes: 20,
  ingredients: [
    { name: "cooked rice", amount: 3, unit: "cup", swap: "cooked quinoa" },
    { name: "eggs", amount: 2, unit: "whole", swap: "firm tofu, cubed" },
    { name: "soy sauce", amount: 2, unit: "tbsp", swap: "tamari" },
    { name: "mixed vegetables", amount: 1.5, unit: "cup", swap: "frozen pea and carrot mix" },
    { name: "garlic", amount: 2, unit: "clove", swap: "1/2 tsp garlic powder" }
  ],
  steps: [
    { text: "Heat oil in a wide pan or wok over high heat.", timerMinutes: 0 },
    { text: "Scramble the eggs, breaking them into small curds, then set aside.", timerMinutes: 2 },
    { text: "Add garlic and vegetables, stir-fry until just tender.", timerMinutes: 3 },
    { text: "Add rice, breaking up clumps, and stir-fry until heated through.", timerMinutes: 4 },
    { text: "Return the eggs, add soy sauce, and toss to combine.", timerMinutes: 1 }
  ],
  tags: ["vegetarian-friendly", "30-minute", "one-pan"]
};

app.post("/api/recipe", async (req, res) => {
  const { ingredients, servings, dietary, simulate } = req.body || {};

  if (simulate && simulatedResponse(simulate, res)) return;

  if (!ingredients || typeof ingredients !== "string" || !ingredients.trim()) {
    return res.status(400).json({ error: "Tell me what ingredients you have first." });
  }

  const prompt = buildPrompt({ ingredients, servings, dietary });
  const caller = PROVIDER === "openai" ? callOpenAI : PROVIDER === "gemini" ? callGemini : callAnthropic;

  try {
    let recipe = await caller(prompt);
    let errors = validateRecipe(recipe);

    // One automatic repair attempt: ask the model to fix its own output.
    if (errors.length) {
      try {
        const repairPrompt = `${prompt}\n\nYour previous attempt was invalid: ${errors.join("; ")}. Return a corrected, complete recipe.`;
        recipe = await caller(repairPrompt);
        errors = validateRecipe(recipe);
      } catch {
        // fall through with original errors
      }
    }

    if (errors.length) {
      return res.status(502).json({ error: "The model's response didn't match the expected shape.", details: errors });
    }

    return res.json(recipe);
  } catch (err) {
    console.error("[/api/recipe]", err);
    if (err.name === "AbortError") {
      return res.status(504).json({ error: "The model took too long to respond." });
    }
    if (err.code === "NO_KEY") {
      return res.status(500).json({ error: `No API key configured for provider "${PROVIDER}". Set it in server/.env.` });
    }
    return res.status(502).json({ error: "The model failed to return a recipe.", details: err.message });
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true, provider: PROVIDER }));

app.listen(PORT, () => {
  console.log(`fridge-to-recipe server listening on http://localhost:${PORT} (provider: ${PROVIDER})`);
});
