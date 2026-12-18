# VisionFlix

A Next.js support portal with a direct link to VisionFlix WhatsApp support. The password-protected admin console manages subscriber records, activity, and the public support email.

## Set up Supabase

1. Create a project in the [Supabase Dashboard](https://supabase.com/dashboard). Keep the Data API enabled for the `public` schema.
2. Open **SQL Editor**, create a query, and run the contents of [supabase/setup.sql](supabase/setup.sql). The script initializes subscriber and settings tables with row-level security and grants access to the backend service role. If you already ran the setup, run the updated script again to add the activity log and keep existing subscriber records.
3. Copy the project URL from **Connect**. From **Project Settings → API Keys**, copy a server-side secret key beginning with `sb_secret_`. An older project can use its legacy `service_role` key instead. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)

## Run locally

Install Node.js 22 or newer. From the project directory, run the following in PowerShell.

```powershell
npm.cmd ci
Copy-Item .env.example .env.local
```

Fill in the four values in `.env.local`.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SECRET_KEY` | Your Supabase server-side secret key. Alternatively set `SUPABASE_SERVICE_ROLE_KEY` for a legacy key. |
| `ADMIN_PASSWORD` | A random admin password of at least 16 characters |
| `ADMIN_SESSION_SECRET` | A separate random signing secret of at least 32 characters |

Run this command twice to generate two independent values for the admin password and signing secret. Keep `.env.local` private and use the unprefixed variable names above.

```powershell
node -p "require('node:crypto').randomBytes(32).toString('hex')"
npm.cmd run dev
```

- [Home](http://localhost:3000) opens the device support page.
- [Admin](http://localhost:3000/admin) uses the password from `.env.local`. Add subscribers, edit or block records, and set the public contact email in **Settings**. JSON import merges up to 500 records per upload by mobile number.
- [Health](http://localhost:3000/api/health) returns HTTP 200 when both database tables are reachable and settings are initialized. HTTP 503 means the server could not complete the database check.

## Production

Set the same environment variables on your hosting platform and serve the app over HTTPS. On Vercel, import this repository as a Next.js project and add the values under **Settings → Environment Variables** before deploying.

To check and run a production build locally:

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd start
```
