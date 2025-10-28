# Create an Admin Account (local helper)

This project stores admin accounts in Supabase Auth and a corresponding `admins` table.

Use the included helper script to create a Supabase auth user and insert the `admins` row.

Prerequisites
- Node.js installed
- Set the Supabase environment variables for the project: `SUPABASE_URL` and `SUPABASE_ANON_KEY` (or `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`)

PowerShell example (run from project root):

```powershell
$env:SUPABASE_URL = "https://your-project.supabase.co"
$env:SUPABASE_ANON_KEY = "eyJhbGciOi..."
node .\scripts\createAdmin.mjs admin@example.com "P@ssw0rd" "Admin Name"
```

Dev-only auto-login
-------------------

If you want a quick dev-only admin without touching Supabase, set these Vite env vars and run the dev server. This will mock an authenticated admin when `import.meta.env.MODE === 'development'`:

PowerShell example:

```powershell
$env:VITE_DEV_ADMIN_EMAIL = "devadmin@example.com"
$env:VITE_DEV_ADMIN_NAME = "Local Dev"
npm run dev
```

Notes:
- This is strictly for local development and does not create any real Supabase auth user.
- For production or staging, always create real admin users via secure backends or the Supabase dashboard.

Notes
- If your Supabase instance requires email confirmation for sign-ups, the script will still create the auth user but you may need to either confirm the user via email or create the user manually in the Supabase dashboard and then insert the `admins` row with the returned user id.
- The script sets `password_hash` to the placeholder `managed_by_supabase_auth` because Supabase Auth manages passwords.

Manual SQL fallback (if needed)
1. Create a user in Supabase Auth.
2. Run the following SQL in Supabase SQL editor (replace values):

```sql
INSERT INTO admins (id, email, password_hash, name) VALUES ('<user-id>', 'admin@example.com', 'managed_by_supabase_auth', 'Admin Name');
```
