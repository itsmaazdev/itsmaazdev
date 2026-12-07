# @itsmaazdev GitHub Profile Repository

A self-contained, animated dark/light GitHub profile system built in **TypeScript**, **HTML/CSS/JS**, and **GitHub Actions** for `@itsmaazdev`.

## Quick Deploy to GitHub (3 Steps)

1. **Create your special GitHub profile repository**
   On GitHub, create a **public** repository named **`itsmaazdev`** under `https://github.com/itsmaazdev` (so the repo URL is `https://github.com/itsmaazdev/itsmaazdev`). Do not initialize it with a README if pushing from local, or force-push cleanly.

2. **Push this folder to `main`**
   ```bash
   cd itsmaazdev
   git init -b main
   git add .
   git commit -m "feat: add animated terminal GitHub profile"
   git remote add origin https://github.com/itsmaazdev/itsmaazdev.git
   git push -u origin main
   ```
   The pre-generated SVGs in `dist/` (`profile-dark.svg` & `profile-light.svg`) render immediately at `https://github.com/itsmaazdev`.

3. **Enable daily auto-refresh in GitHub Actions**
   In your repo on GitHub, go to **Settings → Actions → General → Workflow permissions**, select **Read and write permissions**, and save.  
   Then go to **Actions → Refresh GitHub Profile SVGs → Run workflow** (and it also runs automatically every day at `00:17 UTC`).

## Local Preview & Customization

- **Quick preview (no server required):** Open `preview/index.html` directly in your browser.
- **Full rebuild + local dev server:**
  ```bash
  npm install
  npm run build    # typechecks TypeScript and regenerates dist/*.svg
  npm run preview  # launches http://127.0.0.1:4173
  ```
- **Customize content, projects, socials, or colors:** Edit `config/profile.config.ts`, then run `npm run build` (or just push to GitHub and let the workflow regenerate `dist/`).
