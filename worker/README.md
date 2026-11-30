# OURS — Couple's Expense Tracker Cloudflare Worker

The backend API for **OURS**, built on Cloudflare Workers. It acts as an encrypted proxy and authentication barrier protecting GitHub Gist storage.

## Security Architecture

- **Zero Client Credential Exposure**: Neither the GitHub Personal Access Token nor the database credentials ever touch the frontend or client bundles.
- **Predefined Credentials**: Fixed username `Salludharsha` with salted/constant-time SHA-256 verification against Cloudflare Worker Secrets.
- **HMAC Signed Sessions**: Emits secure, HttpOnly, SameSite=None, Secure cookies to maintain long-lived authenticated sessions between both partners.
- **Brute Force Protection**: IP rate-limiting on `/api/login` (maximum 5 attempts per minute).
- **Optimistic Concurrency Control**: Tracks Gist revision tags (ETag / Commit SHA) to detect concurrent device updates and safely reconcile conflicting writes without silently overwriting data.

---

## Environment Secrets Setup

In your Cloudflare Worker dashboard or via `wrangler`, configure the following secrets:

```bash
cd worker
npm install
```

### 1. Generate SHA-256 Hash of Your Password

Generate the SHA-256 hash of your chosen secret password:

```bash
# On Mac/Linux:
echo -n "YourSecretPassword" | shasum -a 256
```

### 2. Set Cloudflare Worker Secrets

Run the following commands:

```bash
# 1. Password Hash
npx wrangler secret put LOGIN_PASSWORD_HASH
# Paste the 64-character hex hash from step 1

# 2. Username
npx wrangler secret put LOGIN_USERNAME
# Enter: Salludharsha

# 3. GitHub Personal Access Token
# Create a fine-grained or classic GitHub Personal Access Token with ONLY the 'gists' permission.
npx wrangler secret put GITHUB_TOKEN

# 4. Dedicated Gist ID
# Create a private GitHub Gist containing a file named 'ours-data.json' or empty, copy the Gist ID from the URL.
npx wrangler secret put GIST_ID

# 5. Session Secret
# Generate a random 32+ character string for HMAC-SHA256 session signatures:
# openssl rand -base64 32
npx wrangler secret put SESSION_SECRET
```

---

## Deploy to Cloudflare

Deploy the worker to Cloudflare's edge network:

```bash
npm run deploy
```

Once deployed, Wrangler will output your worker URL:
`https://ours-worker.<your-account>.workers.dev`

---

## API Endpoints

- `GET /api/health` - Public health check.
- `POST /api/login` - Authenticate with `{ username, password }`. Sets HttpOnly cookie.
- `POST /api/logout` - Invalidate session cookie.
- `GET /api/data` - Retrieve latest household dataset and current revision ETag.
- `PUT /api/data` - Save updated household dataset with revision check.
