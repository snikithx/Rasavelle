# Rasavelle World Cuisine automation pipeline

This project now includes a repeatable asset-research workflow for all 220 World Cuisine dishes.

## Chosen approach
- **Images:** real photographs from Wikimedia Commons, filtered for openly licensed/public-domain candidates. The script downloads one candidate per dish, crops it to 1200 × 900 (4:3), and records creator, source page and license.
- **Recipes:** dish-specific source research. Each record has its own source URL, measured ingredients, servings, preparation/cooking time and method fields. Nothing is marked verified automatically.
- **Validation:** the validator fails any record without an approved image, attribution, recipe source, ingredients and steps.

## Run it
Install dependencies:

```bash
python -m pip install requests pillow
```

From the Rasavelle project root:

```bash
python tools/world_cuisine_pipeline.py --images
python tools/world_cuisine_pipeline.py --validate
```

To process a small test batch first:

```bash
python tools/world_cuisine_pipeline.py --images --limit 10
```

## Important quality controls
1. A downloaded image is a **candidate**, not an automatically approved match. Check that it depicts the named dish, not a similar dish.
2. Review the license and attribution details before publishing. Keep the source and creator credit.
3. Recipes are not marked verified by the downloader. Research each dish against a reliable, dish-specific source; record the source URL, ingredient quantities and method; then set `recipe_status` to `verified` only after review.
4. Regional recipes vary. Record the chosen regional/traditional version in the source notes rather than claiming one universal recipe.
5. Run `--validate` before release. A clean result is required before calling the 220-dish collection complete.

## Manifest
`data/world-cuisine/manifest.json` contains 220 dish records across 11 cuisines. Candidate image metadata and reviewed recipe content are stored against each dish.

## Current status
This is the automation foundation, not a completed 220-dish content release. No candidate is silently labelled as approved, and no recipe is labelled verified without source review.
