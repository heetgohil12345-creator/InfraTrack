# InfraTrack — Google OAuth & `@gmail.com` Setup Guide

## 1. Environment Variables (`.env`)
Copy `.env.example` to `.env` in the repository root and set your public Supabase project keys (never add `service_role` or client secrets to `.env` or frontend code):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

## 2. Database Schema & Role Allowlist (`backend/schema.sql`)
Run `backend/schema.sql` in your **Supabase SQL Editor**:
- Creates `public.staff_role_allowlist (email, role)` and updates `public.handle_new_auth_user()` so:
  - Only exact `@gmail.com` accounts are accepted by Supabase Auth.
  - Staff roles (`admin`, `pm`, `civil`, `material`, `safety`) are resolved from `staff_role_allowlist` or the existing role tables—never from user-editable signup metadata.
- Pre-register staff `@gmail.com` accounts before they sign in with Google:

```sql
INSERT INTO public.staff_role_allowlist (email, role) VALUES
  ('your.admin@gmail.com', 'admin'),
  ('your.pm@gmail.com', 'pm')
ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role;
```

## 3. Enable Google OAuth in Google Cloud & Supabase
1. **Google Cloud Console**:
   - Create/select a project → **APIs & Services → OAuth consent screen** (External, add your app name and test users if in testing).
   - **Credentials → Create Credentials → OAuth client ID** (Web application).
   - Add Authorized JavaScript origins: `http://127.0.0.1:5173` (and your production URL).
   - Add Authorized redirect URI from Supabase: `https://<your-project-id>.supabase.co/auth/v1/callback`.
2. **Supabase Dashboard**:
   - **Authentication → Providers → Google**: Enable **Google** and paste your Google **Client ID** and **Client Secret**.
   - **Authentication → URL Configuration**:
     - **Site URL**: `http://127.0.0.1:5173` (or your production URL).
     - **Redirect URLs**: Add `http://127.0.0.1:5173`, `http://localhost:5173`, and your production URL.
