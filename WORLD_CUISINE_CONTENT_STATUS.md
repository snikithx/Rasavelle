# World Cuisine content status

This is an incremental asset/content pass, not a completed 220-recipe release.

## Completed in this batch
- Added a newly generated, dish-specific food photograph for Mexican Beef tacos.
- Wired the cuisine-specific image override to `assets/images/mexican-beef-tacos.webp`.

## Still outstanding
- Individual high-resolution images for the other 219 World Cuisine dishes.
- Dish-by-dish ingredient lists, quantities, and methods checked against recipe sources.
- Removal/replacement of generic cuisine-wide recipe templates throughout the World Cuisine flow.

## Accuracy note
Recipes vary by region and household. Do not describe the catalogue as 100% authentic or fully verified until each dish record has been individually sourced and checked.


## Additional journal and visual fixes in this update
- Reworked the Personal Recipe Journal View recipe click path to call a global recipe-ID resolver.
- The resolver reads the exact saved record from `personal_recipes`; the detail portal renders the saved title, timings, servings, ingredient lines, method steps, notes, and stored photo without substituting a catalogue recipe.
- Added explicit portal visibility activation as a fallback after navigation, plus a direct Back to My Cookbook action.
- Added dark-theme contrast overrides so the personal recipe detail's white panels use dark text.
- Standardized World Cuisine dish-photo containers to a 4:3 landscape crop using `object-fit: cover`, preventing image stretching and letterboxing.
- JavaScript syntax checks passed; all 140 existing cuisine image override paths were confirmed to exist.

## Remaining limitations
- This update does not replace all 220 World Cuisine images with individually generated high-resolution photos.
- The existing 140 cuisine-specific image files are retained; their source quality varies and CSS cropping cannot improve source resolution.
- The full 220 dish-by-dish recipe sourcing and accuracy review remains outstanding.
- A live browser click-through test was not available in this build environment, so please test the View recipe flow after replacing the site files.


## Dish-specific recipe safety change
- Removed the generic cuisine-wide fallback ingredient/method templates from the World Cuisine recipe-opening path.
- A dish now opens an existing exact-title catalogue recipe when available; otherwise it displays an honest verification notice instead of presenting unrelated ingredients as that dish's recipe.
- This is an interim accuracy safeguard, not completion of the 220 recipe records.


## Automation foundation added
- Added a 220-dish structured manifest at `data/world-cuisine/manifest.json`.
- Added `tools/world_cuisine_pipeline.py` to search Wikimedia Commons for openly licensed individual image candidates, download them, crop to 1200×900 WebP, and preserve source/license/creator metadata.
- Added a strict validator that refuses to pass recipes without source URLs, ingredient lists, steps, and approved images with attribution.
- Candidate images are not automatically approved; recipe records are not automatically marked verified. This avoids publishing a wrong dish photo or invented recipe as authentic.


## Continued local-project update
- Disabled display of legacy collage-derived cuisine image overrides.
- Removed the random LoremFlickr fallback so a dish cannot silently show an unrelated search image.
- Gallery now displays only exact approved image mappings; otherwise it uses an honest photo placeholder.
- Added an image and recipe QA standard, source metadata fields, and an initial dish-specific Idli Sambar research reference.
- This is a quality safeguard and sourcing step; it is not the completed 220-image / 220-recipe collection.
