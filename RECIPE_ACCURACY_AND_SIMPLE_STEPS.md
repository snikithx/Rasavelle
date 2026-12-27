# Recipe accuracy and simple cooking instructions

## Simple step explanations
The guided cooking view now shows the original recipe step plus an **Easy explanation** and a **How to know it is ready** note. The helper uses short sentences and directs children to ask an adult for hot, sharp, or otherwise hazardous tasks. It preserves the original recipe step rather than replacing it with a guessed instruction.

## Ingredient accuracy
Existing ingredient lists and quantities have not been silently rewritten. They must be checked recipe by recipe against a dish-specific reliable source before being called accurate. The audit tracker is `data/recipe-accuracy-audit.json`; each recipe starts as `needs_source_review` / `needs_step_review`.

## Verification rule
Only set a recipe to verified after checking:
- Every ingredient and quantity against the cited recipe source.
- Servings and any scaling assumptions.
- The order and completeness of the cooking steps.
- Doneness and food-safety guidance, especially for meat, fish and eggs.
- Whether optional ingredients are clearly labelled as optional.

The child-friendly helper is a readability aid, not a substitute for adult supervision or source verification.
