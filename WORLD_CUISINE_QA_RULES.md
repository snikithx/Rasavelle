# Rasavelle World Cuisine – content QA and sourcing rules

## Current project state
- 220 named dishes across 11 cuisines.
- The legacy dish photo overrides were generated from collage crops and are **not approved**.
- The gallery now only displays a photo when an exact `cuisine|dish` entry exists in `approvedCuisineImages`. It no longer falls back to random LoremFlickr search images.
- A missing approved image uses the existing "Photo coming soon" placeholder rather than showing a wrong dish or a collage fragment.

## Image approval standard
For each dish, add one exact entry to `approvedCuisineImages` in `assets/js/rasavelle-ecosystem.js` after:
1. Confirming the photograph clearly depicts that dish (not a related dish).
2. Confirming it is a single photograph, not a collage, poster, menu, or screenshot.
3. Checking that it is at least 1200 px wide, has a landscape crop, and has no watermark/text.
4. Recording source URL, creator, and license in `data/world-cuisine/manifest.json`.
5. Cropping with `tools/world_cuisine_pipeline.py` to 1200×900 WebP.

## Recipe approval standard
Every recipe must have:
- A dish-specific, accessible source URL and source name.
- A named regional/traditional style where relevant.
- Ingredient names and measured quantities.
- Serving yield, prep time, and cook time.
- Ordered, actionable method steps.
- Notes for optional or regionally variable ingredients.
- `recipe_status: "verified"` only after a human reviewer checks the full recipe against the cited source.

Never infer a complete ingredient list from a cuisine description or another dish. Do not reuse the same generic template across dishes.

## Initial research references
- Your Food Lab, Chef Sanjyot Keer, Idli Sambar (detailed idli batter and sambar ingredient quantities, timings and yield): https://www.youtube.com/watch?v=_QLLo1b5Zcw
- The Bloom Health Indian recipe index (regional categorization and dish discovery): https://thebloomhealth.com/recipes/indian
- The Rock Is Cooking recipe index (Indian regional coverage and recipe discovery): https://therockiscooking.com/recipes
- Restaurant Clicks, Idli Sambar (ingredient-list cross-check candidate): https://restaurantclicks.com/food/best-indian-dishes/

These are discovery/cross-check references. Recipe records should not be marked verified based on an index page alone.
