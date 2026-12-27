# Rasavelle Kitchen Intelligence — v11

This is an upgrade to the existing Rasavelle project, not a replacement.

## Added in this update
- **Kitchen Intelligence** portal integrated into the existing My kitchen navigation.
- **Indian pantry**: ingredient, category, quantity, unit, purchase date and expiry date; edit, remove and mark finished; local persistence; expiry-first ordering; recipe-catalogue matching with available/missing ingredients and match percentages.
- **Rescue My Leftovers**: cooked leftovers and raw ingredients, storage-age/condition questions, conservative safety gate, and recipe-catalogue suggestions. Unsafe or uncertain cooked leftovers are not used in suggestions.
- **Family meal intelligence**: household size, diet, spice preference, budget, cooking time, cuisine preferences, dislikes and allergies; explicit consent before saving; seven-day catalogue-based meal plan.
- Existing AI chat now sends the pantry and saved family preferences to the server-side Netlify function as optional context. Family preferences are only stored after the user checks the consent box.
- Existing recipe pages, journal, meal planner and search remain in place.

## Storage
Pantry and family preferences are stored in this browser using localStorage. They are not cloud-synchronised. Clear them from the Kitchen Intelligence page or the browser's site data.

## AI backend
The AI function is in `netlify/functions/rasavelle-chat.mjs`. It uses the OpenAI Responses API with `gpt-6-luna`; API keys stay in Netlify environment variables, never in frontend code.

Required Netlify environment variables (scope: Functions):
- `OPENAI_API_KEY` — your OpenAI API key; add it directly in Netlify, never in GitHub.
- `RASAVELLE_ALLOWED_ORIGIN` — `https://snikithx.github.io`

The frontend endpoint is `https://rasavelle-ai-backend.netlify.app/.netlify/functions/rasavelle-chat`.

## Deployment layout
- GitHub Pages serves the website from the repository root as before.
- Netlify publishes only `netlify-public/` and runs functions from `netlify/functions/`. This keeps the function source outside the publish directory.
- Connect the GitHub repository to the Netlify project `rasavelle-ai-backend`. Do not change GitHub Pages' root publishing setup.
- After setting environment variables, trigger a new production deploy so the function receives them.

## Important limitations
- The pantry matcher and weekly family plan are local catalogue-based logic, not generated AI. Match percentages describe ingredient overlap only; they are not guarantees of suitability.
- Budget amounts are saved as preferences but no live grocery prices are fetched. The plan does not claim verified market prices.
- Recipe data quality depends on the existing catalogue. The family planner selects catalogue entries and does not calculate nutritionally complete menus.
- Voice control, live market pricing, cloud sync, user accounts, ratings/reviews and achievements are not implemented in this update.
- Food safety guidance is deliberately conservative. If storage history is uncertain, discard questionable cooked food; reheating does not repair unsafe storage.
