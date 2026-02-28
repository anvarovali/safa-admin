# Deploying to Vercel (Staging + Production)

Deploy **from this folder** using the Vercel CLI — no GitHub required. Two domains: one for **staging**, one for **production**.

## How it works

- **`vercel`** → Preview deployment → uses **staging** config (`.env.staging` + Preview env vars) → **staging domain**
- **`vercel --prod`** → Production deployment → uses **production** config (`.env.production` + Production env vars) → **production domain**

Vercel sets `VERCEL_ENV` automatically (`production` when you use `--prod`, `preview` otherwise). The build uses that to pick the right Vite mode.

---

## 1. Install Vercel CLI and log in

```bash
npm i -g vercel
vercel login
```

---

## 2. Link this project (first time only)

From the project root:

```bash
vercel link
```

- Choose your Vercel account/team.
- Create a new project or link to an existing one.
- Accept the default settings (or set root to `.`, build command is read from `vercel.json`).

---

## 3. Set environment variables in Vercel

In **[vercel.com](https://vercel.com) → Your Project → Settings → Environment Variables** add:

### Production (used when you run `vercel --prod`)

| Name                   | Value                         | Environment |
|------------------------|-------------------------------|-------------|
| `VITE_SUPABASE_URL`    | your production Supabase URL  | Production  |
| `VITE_SUPABASE_ANON_KEY` | your production anon key    | Production  |
| `VITE_MASTER_UUID`     | your production admin UUID   | Production  |

### Preview / Staging (used when you run `vercel`)

| Name                   | Value                         | Environment |
|------------------------|-------------------------------|-------------|
| `VITE_SUPABASE_URL`    | your staging Supabase URL     | Preview     |
| `VITE_SUPABASE_ANON_KEY` | your staging anon key       | Preview     |
| `VITE_MASTER_UUID`     | your staging admin UUID       | Preview     |

No need to set `VITE_MODE` — the build picks staging vs production from `VERCEL_ENV`.

---

## 4. Add your staging domain (new domain for staging)

To serve staging deployments on a **new custom domain**:

1. Open **[vercel.com](https://vercel.com)** → your project (**safa-admin**) → **Settings** → **Domains**.
2. Click **Add** and enter your new staging domain (e.g. `staging.yourdomain.com` or `admin-staging.yourdomain.com`).
3. After the domain is added, click **Edit** (or the three dots) next to that domain.
4. Set **Assign to** → **Preview** (so all `vercel` deploys use this domain). Save.
5. Follow the DNS instructions Vercel shows (add the CNAME or A record at your DNS provider).
6. Deploy staging so the new domain gets the latest build:
   ```bash
   vercel
   ```

Once DNS has propagated, your new staging URL will show the app. Every time you run `vercel`, that domain updates to the latest staging deployment.

**Production domain** (optional): Add a second domain the same way and leave it assigned to **Production**; it will serve `vercel --prod` deployments.

---

## 5. Deploy from here

From this folder:

**Deploy to staging (preview):**
```bash
vercel
```
or `vercel deploy` (no flag). Builds with staging config and deploys to the preview URL and your **staging domain**. There is no `--staging` option — staging = default deploy without `--prod`.

**Deploy to production:**
```bash
vercel --prod
```
or `vercel deploy --prod`. Builds with production config and deploys to your **production domain**.

Each command uploads the current project and runs the build on Vercel using the env vars you set for Production vs Preview.
