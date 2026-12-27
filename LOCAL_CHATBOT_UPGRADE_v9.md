# Rasavelle local chatbot upgrade (v9)

This update improves the existing browser-based assistant without a paid API or external AI service.

## Improvements
- More forgiving text normalization for common typos, repeated letters, contractions, abbreviations and casual shorthand.
- Natural responses to greetings, thanks, reactions, casual profanity and conversational turns.
- More cooking-help intents for sour, spicy, salty, bland, dry, burnt, watery and overly thick food.
- Appliance-aware fallback when someone does not have an oven, microwave or blender.
- Captures recent chat bubbles and passes them to the response function for basic follow-up context.
- Keeps the current website design and existing browser storage approach.

## Important limitation
This remains a local, rule-based JavaScript assistant. It does not understand arbitrary language like a large AI model, cannot reliably infer every typo or topic, and does not learn from conversations. It makes no AI API calls and requires no API key or paid subscription. The website should not describe this as unlimited or human-level understanding.

## Validation
JavaScript syntax checked with `node --check` for `assets/js/rasavelle.js` and `assets/js/rasavelle-ecosystem.js`.
