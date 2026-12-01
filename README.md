# Postify Maroc

Turns a product photo into an advertising poster (square post, story, landscape) plus a ready-to-publish caption (French, darija, Arabic) for Instagram, Facebook and WhatsApp.

- **Poster**: drawn in the browser (canvas). The photo never leaves the device. PNG/JPG export, share via the phone.
- **Caption**: built-in templates (3 variants, works with no internet API at all). AI is **optional** through the Gemini API (server-side key).
- No dependencies: Node.js 18+ is enough.

## Studio (new)

- **Background removal**: `@imgly/background-removal` runs in the browser (free, no limit). The first time, it downloads the model (~40 MB) from the IMG.LY/jsDelivr CDN. License **AGPL-3.0** → this project is AGPL too: if you put it online, the code must stay public.
- **Ready-made backgrounds**: studio, beige, marble, wood, zellige, Essaouira sea, dark, custom color. Drawn in code: free and unlimited.
- **AI backgrounds (optional)**: Cloudflare Workers AI, `flux-1-schnell` model. Only the backdrop is generated; the real product is kept as-is.
  - Free plan: 10,000 neurons/day, reset at 00:00 UTC. Once exceeded, calls fail (no charge on the Workers Free plan). Don't switch to Workers Paid if you want zero cost.
  - Setup: dash.cloudflare.com → copy the *Account ID* → *My Profile → API Tokens → Create Token → "Workers AI"* template → put both values in `.env` (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`) or in Vercel's variables.
- **Light and color**: automatic enhancement + manual sliders, shadow and reflection under the product.

## Starting locally

```bash
cp .env.example .env    # optional: add GEMINI_API_KEY
npm start               # http://localhost:3000
npm run check           # syntax checks + template tests
```

## Free deployment (Vercel, Hobby plan)

1. Create a GitHub repo and push the project (`.env` is ignored).
2. On vercel.com → *Add New Project* → import the repo. No build command is needed: `vercel.json` serves `public/` and the functions in `api/`.
3. (Optional) *Settings → Environment Variables*: `GEMINI_API_KEY`, `GEMINI_MODEL`, `RATE_LIMIT_PER_HOUR`, then *Redeploy*.

Limits: the Hobby plan is free but reserved for **non-commercial** use according to Vercel's terms. For a commercial service, check their pricing. Netlify or Cloudflare Pages also work, but only for `public/` (static mode, without AI).

## AI (Gemini) — quotas

- Key created at https://aistudio.google.com/apikey. The free tier has per-minute and per-day quotas that depend on the model and change over time: check them in AI Studio. **Do not enable billing** if you want zero cost.
- On the free tier, Google may use the data to improve its products: don't enter sensitive information.
- On a quota error (429) or an outage, the app automatically switches to the built-in templates.
- `RATE_LIMIT_PER_HOUR` limits requests per IP (memory only, approximate on serverless).
