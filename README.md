# CampusShare

**Give your stuff a second semester.**

CampusShare is a campus-focused marketplace web app where students can list items to sell, give free, or swap, chat inside the app, negotiate offers, and meet on campus.

## Stack

- React + Vite (plain JavaScript)
- Plain CSS with CSS variables
- Supabase (Postgres, Auth, Storage, Realtime)
- Vercel (hosting)

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your Supabase project details:

```bash
cp .env.example .env
```

- `VITE_SUPABASE_URL`: your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: your Supabase **anon** public key

Never commit `.env`, service-role keys, or OAuth client secrets.

### 3. Run the app

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

### 4. Customize campus settings

Edit `src/config/college.js` to set your college name and campus meetup points.

## Supabase setup

### Database migrations

Run the SQL files in `supabase/migrations/` in numeric order (`0001_...`, `0002_...`) using the Supabase SQL Editor.

### Google sign-in

1. In Google Cloud Console, create an OAuth 2.0 Client ID (type **Web application**).
2. Copy the callback URL shown in Supabase (**Authentication → Providers → Google**) into Google Cloud's authorized redirect URIs.
3. Paste the Google Client ID and Client Secret into Supabase (**Authentication → Providers → Google**).
4. In Google Cloud, set the OAuth consent screen publishing status to **In production** (basic email and profile scopes do not require verification).
5. In Supabase (**Authentication → URL Configuration**), add `http://localhost:5173` and your deployed Vercel URL to Redirect URLs.

### Email code (OTP) & custom SMTP

Supabase's built-in email sender has strict rate limits. Configure custom SMTP so 6-digit login codes deliver reliably:

1. In Supabase (**Project Settings → Authentication → SMTP Settings**), connect a provider such as Brevo or Resend.
2. In Supabase (**Authentication → Email Templates → Magic Link**), update the template so it displays `{{ .Token }}` (the 6-digit sign-in code).

### Weekly keep-alive GitHub Action

To prevent a free Supabase project from pausing after 7 days of inactivity, add these repository secrets in GitHub (**Settings → Secrets and variables → Actions**):

- `SUPABASE_URL`: your Supabase project URL
- `SUPABASE_ANON_KEY`: your Supabase anon public key
