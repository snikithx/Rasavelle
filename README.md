# Rasavelle

Rasavelle is a recipe discovery and cooking companion website. It includes recipe browsing and search, recipe details, ingredients and cooking steps, plus a conversational cooking assistant.

## Notes

- Most recipe images are embedded as data URIs in `assets/js/rasavelle.js`, so the current site does not require a separate image download directory.
- `migration/` is reserved for future database/data migrations. No backend database migration scripts existed in the supplied static site.
- Google Fonts and one external Unsplash image are referenced remotely.
- Review rights for third-party recipe data, images, fonts and other external resources before redistribution.

## License

MIT. See [LICENSE](LICENSE).


## Added cooking ecosystem features

- Weekly meal planner with seven days, four meal slots, automatic local plan generation, week navigation and shopping-list aggregation.
- Personal recipe journal with create/edit/delete, search and photo uploads stored in IndexedDB.
- Ingredient pantry matcher with dietary/time filters and missing-ingredient grouping.
- Recipe of the day and world-cuisine discovery cards.
- Local ratings/reviews, recently viewed recipes and profile cooking stats.
- Local cooking helper demos for substitutions, common cooking fixes and unit conversion.


## International recipe additions
Added source-based Chicken Tinga-Style Enchiladas (Mexico), Classic Hummus (Middle East), and Tomato & Basil Bruschetta (Italy), with dish-specific photo assignments and a source audit record. Guided cooking explanations now use adult-neutral, plain-language wording.


## Kitchen Intelligence (v11)
See [KITCHEN_INTELLIGENCE_v11.md](KITCHEN_INTELLIGENCE_v11.md) for the new pantry, leftovers, family planning and backend setup.
