# OURS — Money & Moments

OURS is a lightweight shared expense tracker for Mohammed and Dharshini. It is a static React + TypeScript + Vite application hosted on GitHub Pages. It stores one encrypted household JSON document in a Secret GitHub Gist; there is no application backend or database service.

> **Security:** the login at `public/auth.json` is only a client-side access gate. Anyone who loads the site can inspect its username and password. It is not authentication and must not be used to protect sensitive access. The Gist token has write access to the account's gists and is held in `sessionStorage` for the current browser tab. GitHub Secret Gists are unlisted, not private databases. The household document is encrypted with AES-GCM before upload. The encryption passphrase is never sent to GitHub, and losing it means losing access to the Gist contents.

## Set up

1. Install Node.js 18 or later and run `npm install`.
2. Replace `REPLACE_WITH_MY_NEW_PASSWORD` in `public/auth.json` with a new password. Do not treat it as secret: it is shipped to every visitor in the built website.
3. Run `npm run dev` and open the local URL printed by Vite.
4. Sign in with the username in `public/auth.json`.
5. Create a GitHub fine-grained personal access token that has **Gists: read and write** permission. Paste it into OURS. The app validates it with `GET /user`; it is kept in this tab's session storage, never committed to the repo or placed in local storage.
6. Enter an existing OURS Gist ID or leave it blank to find the Gist by description. If none is found, OURS creates a Secret Gist.
7. Set a strong encryption passphrase of at least 10 characters. Enter the same passphrase on each device. New Gist data is AES-GCM encrypted with a key derived using PBKDF2-SHA-256.

Both devices need their own GitHub token, the same Gist ID, and the same encryption passphrase. The Gist contains an encrypted envelope rather than readable transaction JSON. JSON exports are decrypted backups and should be stored carefully; CSV exports are also plaintext.

## GitHub Pages deployment

The workflow in `.github/workflows/deploy.yml` builds and deploys on pushes to `main`. It configures Vite's base path from the repository name; no API keys or GitHub token are injected into the build.

1. Push the repository to GitHub and set the default deployment branch to `main`.
2. In **Settings → Pages**, select **GitHub Actions** as the source.
3. Push a commit to `main` or manually run **Deploy to GitHub Pages** from the Actions tab.
4. Replace the public login password in `public/auth.json` before deploying. Remember, this is visible in the deployed assets.

## Features

- Expense and income records with edit/delete, filters and Indian Rupee formatting.
- Household and category budgets, monthly insights, seven-day spending, and savings goals with contributions.
- Refresh on focus and every 30 seconds; writes check the Gist revision and attempt a three-way merge by record ID.
- AES-GCM encrypted Gist data, passphrase rotation, CSV export, JSON backup and validated restore.
- Responsive desktop sidebar, mobile bottom navigation and transaction sheet.

## Limitations

GitHub Gist updates replace a whole file and do not provide an atomic compare-and-swap transaction. OURS checks the revision before writing and refuses overlapping record edits, but two writes that race after the check can still overwrite each other. Refresh before important edits and retain backups. The access gate does not provide per-user authorization; anyone with the Gist token can read or alter the Gist, although its content is encrypted without the passphrase.

Run `npm run build` for the production build and `npm test` for the utility tests.
