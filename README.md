# Rasavelle

Rasavelle is a recipe discovery and cooking companion website. It includes recipe browsing and search, recipe details, ingredients and cooking steps, plus a conversational cooking assistant.

## Project structure

```text
rasavelle/
├── index.html
├── assets/
│   ├── css/
│   │   └── rasavelle.css
│   ├── js/
│   │   └── rasavelle.js
│   └── images/
│       └── README.md
├── public/
│   └── 404.html
├── migration/
│   └── README.md
├── .gitignore
├── LICENSE
└── README.md
```

## Run locally

Open `index.html` in a modern browser, or start a local server:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy on GitHub Pages

1. Create a repository named `rasavelle`.
2. Upload the project files and folders to the repository root.
3. Open **Settings → Pages**.
4. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
5. GitHub Pages will serve the root `index.html`.

The `public/404.html` file is included as a custom not-found page; the main site entry point remains the root `index.html`.

## Notes

- Most recipe images are embedded as data URIs in `assets/js/rasavelle.js`, so the current site does not require a separate image download directory.
- `migration/` is reserved for future database/data migrations. No backend database migration scripts existed in the supplied static site.
- Google Fonts and one external Unsplash image are referenced remotely.
- Review rights for third-party recipe data, images, fonts and other external resources before redistribution.

## License

MIT. See [LICENSE](LICENSE).


## Premium cookbook modules

The original Rasavelle application remains in `index.html`, `assets/css/rasavelle.css`, and `assets/js/rasavelle.js`. The added local-first modules are in `assets/js/rasavelle-ecosystem.js`. `style.css` and `script.js` are root-level convenience copies for the requested source-file naming. Uploaded personal recipe photographs are stored in IndexedDB, not localStorage. AI tools are explicitly local demo helpers; connect a secured backend/API to enable a real AI model.

## Added cooking ecosystem features

- Weekly meal planner with seven days, four meal slots, automatic local plan generation, week navigation and shopping-list aggregation.
- Personal recipe journal with create/edit/delete, search and photo uploads stored in IndexedDB.
- Ingredient pantry matcher with dietary/time filters and missing-ingredient grouping.
- Recipe of the day and world-cuisine discovery cards.
- Local ratings/reviews, recently viewed recipes and profile cooking stats.
- Local cooking helper demos for substitutions, common cooking fixes and unit conversion.

### AI integration status

The assistant additions are **local demo logic**, not a live generative AI service. A production AI integration requires a server-side endpoint and API key stored on the server; never expose provider API keys in browser JavaScript. Ingredient-to-weight conversions require ingredient-specific density and are intentionally not guessed.

### Storage

Small structured data is stored in localStorage. Uploaded recipe photos are stored as blobs in IndexedDB. Browser storage is local to the device/browser and is not cross-device sync.


## International recipe additions
Added source-based Chicken Tinga-Style Enchiladas (Mexico), Classic Hummus (Middle East), and Tomato & Basil Bruschetta (Italy), with dish-specific photo assignments and a source audit record. Guided cooking explanations now use adult-neutral, plain-language wording.


## Kitchen Intelligence (v11)
See [KITCHEN_INTELLIGENCE_v11.md](KITCHEN_INTELLIGENCE_v11.md) for the new pantry, leftovers, family planning and backend setup.
