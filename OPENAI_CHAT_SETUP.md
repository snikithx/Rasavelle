# Rasavelle AI chat – Netlify + OpenAI setup

This integration keeps the OpenAI secret on Netlify. The GitHub Pages website calls a Netlify Function; the browser never receives the API key.

## 1. Add the secret in Netlify
Open the Netlify project `glistening-basbousa-2c93d4`:
https://app.netlify.com/projects/glistening-basbousa-2c93d4

Go to **Project configuration → Environment variables** and add:

- `OPENAI_API_KEY` = your OpenAI secret key (mark as secret; scope: Functions; all deploy contexts)
- `RASAVELLE_ALLOWED_ORIGIN` = `https://snikithx.github.io` (scope: Functions; all deploy contexts)

Never add the API key to GitHub, HTML, JavaScript, or this ZIP.

## 2. Connect the GitHub repository to Netlify
In the Netlify project, configure continuous deployment and connect the GitHub repository that contains Rasavelle. The `netlify.toml` in this project sets the publish directory to the repository root and functions directory to `netlify/functions`.

If the Netlify project is already connected to the Rasavelle GitHub repository, skip this step.

## 3. Commit and push the project
Copy the contents of this ZIP's `rasavelle/` folder into the root of the existing Rasavelle GitHub repository, replacing the older files. Commit and push to `main`.

Netlify should build and deploy the Function from that repository. The public website can continue to be used on GitHub Pages at https://snikithx.github.io/Rasavelle/.

## 4. Redeploy after adding environment variables
Netlify Functions receive environment variables at deploy time. After adding or changing either variable, trigger a new deploy.

## 5. Test
Open the GitHub Pages website and send a simple message in both the full assistant and the recipe cooking assistant. The function endpoint is:

`https://rasavelle-ai-backend.netlify.app/.netlify/functions/rasavelle-chat`

A direct browser visit to that URL is not a chat test; it expects a POST request from the website.

## Security and usage notes
- Model: `gpt-6-luna`, via the OpenAI Responses API.
- The function checks the request Origin against `RASAVELLE_ALLOWED_ORIGIN`.
- Netlify function rate limiting is configured to 20 requests per IP per minute.
- The backend limits each message and recent conversation history.
- OpenAI API usage is billed separately. Set a usage budget/alert in the OpenAI Platform.
- The key is not stored in this project or ZIP.
