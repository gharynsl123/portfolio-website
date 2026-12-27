# Gharyn Portfolio

Personal portfolio website for **Ananda Gharyn Sinulingga** — Full-Stack Web Developer.
Single static site (`index.html`) + a GitHub Actions sync workflow. No build step, no npm dependencies.

## 🔐 Token safety (important)

This repository is **public**, so **no API token is ever placed in `index.html` or any client-side file**.

How the GitHub data stays up to date safely:

1. `.github/workflows/update-projects.yml` runs automatically every 6 hours (and on manual trigger / config changes).
2. It uses the **built-in `secrets.GITHUB_TOKEN`** provided by GitHub Actions — short-lived, scoped to this repo, and never visible to visitors.
3. `scripts/update-projects.js` fetches all public repositories + your public starred list and writes **`projects.json`** (public data only, no secrets).
4. The browser only reads `projects.json` — so visitors don't hit GitHub API rate limits and no token can leak.

> **If you ever need private repositories included:** create a personal access token as a **repository secret** named `GH_PAT` (`Settings → Secrets and variables → Actions → New repository secret`), then in `.github/workflows/update-projects.yml` change `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}` to `GITHUB_TOKEN: ${{ secrets.GH_PAT }}`. Never paste that token into code or commit it. For a public portfolio, the built-in token is enough.

You can also trigger a sync manually anytime: **Actions → Sync GitHub Projects → Run workflow**.

## ⭐ Featured projects (by starring)

- **All public repositories** are shown (no artificial limit), loaded progressively with **infinite scroll** as you scroll down.
- Any repo you **star on GitHub** is automatically marked **Featured**, gets a badge, and is sorted to the top.
- The page also checks your public starred list live, so starring a repo takes effect immediately without waiting for the scheduled workflow.
- Featured repos can be filtered with the **★ Featured** button.

## ⚙️ Configuration

Edit `portfolio.config.json` (single source of truth):

```json
{
  "githubUsername": "gharynsl123",
  "excludeForks": true,
  "excludeRepos": ["gharynsl123"],
  "projectsBatchSize": 12,
  "formProvider": "mailto",
  "formEndpoint": "",
  "formAccessKey": "",
  "contactEmail": "persolna1243@gmail.com"
}
```

| Field | Meaning |
| --- | --- |
| `githubUsername` | Your GitHub username (required) |
| `excludeForks` | `true` hides forked repos (default); set `false` to include them |
| `excludeRepos` | Repo names to hide (`gharynsl123` is the profile/README repo, not a project). Set `[]` to show literally everything |
| `projectsBatchSize` | How many project cards load per scroll batch |
| `formProvider` | `mailto` (default), `formspree`, `web3forms`, or `custom` |
| `formEndpoint` | Form backend URL / Formspree form ID URL (see below) |
| `formAccessKey` | Public access key for Web3Forms (only if using `web3forms`) |
| `contactEmail` | Direct email address & mailto fallback |

After changing config, push to `main` or run the workflow manually to regenerate `projects.json`.

## ✉️ Contact form

The form supports multiple providers via `portfolio.config.json` — **no secret token is ever needed in the frontend**:

| `formProvider` | Setup | Delivery |
| --- | --- | --- |
| `"mailto"` **(default)** | None | Opens the visitor's email app with the message pre-filled + "Open Email" / "Copy email" fallback buttons. Works immediately with zero third-party dependency. |
| `"formspree"` | Free account → create form → set `formEndpoint` to `https://formspree.io/f/YOUR_FORM_ID` | Direct to inbox via AJAX. A Formspree form ID is public and safe to commit. |
| `"web3forms"` | Get a free access key at web3forms.com → set `formAccessKey` | Direct to inbox via AJAX. Access key is a public key, not a secret token. |
| `"custom"` | Set `formEndpoint` to your own POST JSON endpoint | Direct to your backend. |

> **Why FormSubmit.co was removed:** its `/ajax/` endpoint returned `Whoops, looks like something went wrong` on direct GET (GET is not allowed — it is POST-only) and timed out on POST during testing, so form delivery was unreliable. Note: opening any POST-only form endpoint directly in a browser will show an error — that does **not** mean the form is broken; only submitting through the website's form is a valid test.

To enable direct-to-inbox delivery with Formspree:
1. Sign up free at [formspree.io](https://formspree.io), create a form for `persolna1243@gmail.com`.
2. Copy the form ID and set in `portfolio.config.json`:
   ```json
   "formProvider": "formspree",
   "formEndpoint": "https://formspree.io/f/YOUR_FORM_ID"
   ```
3. Push to GitHub (Vercel auto-deploys). Done.

## ✨ Scroll experience

- **Scroll progress bar** at the top of the viewport
- **Parallax hero** depth layers reacting to scroll
- **Scrollytelling "How I Work"** section with a sticky visual panel that changes as you scroll through chapters
- **Scroll-triggered animations**: staggered reveals, animated stat counters, active navigation highlighting
- **Infinite scroll** for the project grid with a "Load more" fallback button
- All motion respects `prefers-reduced-motion`

## 🧪 Run locally

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000`. (`projects.json` is already generated in the repo, so it works even without running the script locally.)

To regenerate `projects.json` manually without an Actions run:

```bash
node scripts/update-projects.js          # public data only
GITHUB_TOKEN=... node scripts/update-projects.js   # optional, for higher rate limits / private repos
```

## 🧩 Content & languages

Content is based on your CV and is available in **English (default)** and **Bahasa Indonesia** via the EN/ID toggle in the navbar. Sections: About, How I Work, Skills (technical + soft skills), Experience, Projects, Education, Certificates, Contact.
