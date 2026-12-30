# Rasavelle Kitchen Intelligence — v11

This is an upgrade to the existing Rasavelle project, not a replacement.

## Added in this update
- **Kitchen Intelligence** portal integrated into the existing My kitchen navigation.
- **Indian pantry**: ingredient, category, quantity, unit, purchase date and expiry date; edit, remove and mark finished; local persistence; expiry-first ordering; recipe-catalogue matching with available/missing ingredients and match percentages.
- **Rescue My Leftovers**: cooked leftovers and raw ingredients, storage-age/condition questions, conservative safety gate, and recipe-catalogue suggestions. Unsafe or uncertain cooked leftovers are not used in suggestions.
- **Family meal intelligence**: household size, diet, spice preference, budget, cooking time, cuisine preferences, dislikes and allergies; explicit consent before saving; seven-day catalogue-based meal plan.
- The existing AI chat has been restored to its v9 local rule-based cooking assistant. It runs entirely in the browser and does not call an external API. Family preferences are stored only after the user checks the consent box.
- Existing recipe pages, journal, meal planner and search remain in place.

## Storage
Pantry and family preferences are stored in this browser using localStorage. They are not cloud-synchronised. Clear them from the Kitchen Intelligence page or the browser's site data.

## Connectivity

This version does not require Netlify, an OpenAI API key, or any backend connection for the chatbot. The local cooking assistant uses the website's built-in response logic.

## Important limitations
- The pantry matcher and weekly family plan are local catalogue-based logic, not generated AI. Match percentages describe ingredient overlap only; they are not guarantees of suitability.
- Budget amounts are saved as preferences but no live grocery prices are fetched. The plan does not claim verified market prices.
- Recipe data quality depends on the existing catalogue. The family planner selects catalogue entries and does not calculate nutritionally complete menus.
- Voice control, live market pricing, cloud sync, user accounts, ratings/reviews and achievements are not implemented in this update.
- Food safety guidance is deliberately conservative. If storage history is uncertain, discard questionable cooked food; reheating does not repair unsafe storage.
