# Fridge → Recipe

List whatever's in your fridge, get back a recipe you can actually cook from:
a scalable ingredient list with swap suggestions, and a step checklist with
per-step timers. Not a chatbot — you type once, the model returns structured
JSON, and the app renders it as interactive components.

## What it looks like

1. Type ingredients into the panel (a few example chips are provided).
2. Optionally set servings and a dietary note.
3. The server asks the model for a recipe, forcing it to answer through a
   JSON schema (Anthropic tool-use, or an OpenAI `json_object` response).
4. The app validates the shape it gets back — on both the server and the
   client — before rendering anything.
5. The recipe renders as an index card: ingredients you can check off and
   flip to reveal a substitution, a servings stepper that rescales every
   amount live, and a step list with countdown timers for anything that
   needs waiting.

## Project layout

```
fridge-to-recipe/
  server/     Express API that talks to the LLM provider
  client/     Vite + React frontend
```

The client never calls the model directly — the API key lives only in
`server/.env`, never in the browser bundle.

## Setup

### 1. Server

```bash
cd server
npm install
cp .env.example .env
# edit .env: set PROVIDER and the matching API key
npm run dev
```

Runs on `http://localhost:8787`.

Three providers are supported — pick whichever's easiest for you:

- **Gemini** (default in `.env.example`, free tier): get a key at
  https://aistudio.google.com/apikey, set `PROVIDER=gemini` and
  `GEMINI_API_KEY=...`. Structured output is requested via Gemini's
  `responseSchema` / `responseMimeType: application/json`.
- **Anthropic**: key at https://console.anthropic.com, `PROVIDER=anthropic`,
  `ANTHROPIC_API_KEY=...`. Structured output via forced tool-use.
- **OpenAI**: key at https://platform.openai.com, `PROVIDER=openai`,
  `OPENAI_API_KEY=...`. Structured output via `response_format: json_object`.

### 2. Client

```bash
cd client
npm install
npm start   # alias for `vite`; also: npm run dev
```

Runs on `http://localhost:5173` and proxies `/api/*` to the server in dev
(see `vite.config.js`). `npm install && npm start` works as-is once the
server is running in another terminal.

No API key, no internet for a real model? Set `PROVIDER=anthropic` with no
key and the server will tell you plainly it's missing one, rather than
hanging — see "Demo mode" below for a way to see the full UI without any
key at all.

### Demo mode (no API key required)

Add `?dev` to the client URL (`http://localhost:5173/?dev`) to reveal four
extra buttons — **malformed**, **empty**, **error**, **slow** — that hit the
server's `simulate` path instead of the real model. This is how the error /
empty / loading states in the grading rubric can be seen on demand without
needing an LLM to misbehave on cue.

## AI usage note

I used Claude to scaffold this project: the overall file layout, the
Express proxy, the validation/normalization pair, and the CSS design
system were drafted with Claude and then reviewed and adjusted by hand —
in particular the stale-request guard in `useRecipeGenerator.js` (abort
controller + monotonic request id) and the server's one-shot repair retry
were things I talked through with it rather than typed from scratch. I did
not have it generate the whole app in one shot; I built it component by
component so I could follow what each piece was doing (and could explain
it in an interview).

## Known limitations

- The "repair" retry (asking the model to fix its own malformed output) is
  a single attempt server-side, not a full backoff/retry queue. A model
  that's persistently broken will surface as one clean error state rather
  than being retried indefinitely.
- Ingredient amount scaling rounds to two decimals; it doesn't convert
  units (e.g. it won't turn 16 tbsp into 1 cup), so extreme serving-size
  changes can produce slightly awkward-looking amounts.
- No persistence — refreshing the page loses the current recipe and any
  checked-off state. Save/reload was a stretch goal I didn't get to.
- No streaming — the recipe appears all at once rather than filling in
  progressively. Also a stretch goal.
- The step timers are simple `setInterval` countdowns; they reset if the
  tab is closed and don't survive a page refresh mid-timer.
- Only tested end-to-end against one provider at a time; the other two
  code paths are written against each provider's documented structured-
  output format (Gemini's `responseSchema`, OpenAI's `json_object`) but
  haven't all been exercised live with every provider's key.

## Time spent

About 8 hours: roughly 1 on planning the schema and provider choice, 3 on
the server (schema, validation, repair retry, simulate mode), 3 on the
client (hook, components, race-condition handling), 1 on the visual
design pass and mobile responsiveness.

## If I kept going

- A refinement loop ("make it vegetarian", "fewer steps") that edits the
  existing recipe object instead of regenerating from scratch.
- Streaming the model's response so ingredients appear before steps finish
  generating.
- Persist recipes (and checked state) to `localStorage` or a small DB so a
  refresh doesn't lose progress.
- Unit-aware scaling instead of naive multiplication.
