# Antigravity Task: Gmail-Only Sign-In and White, Blue, Purple Glass UI

## Goal

Update InfraTrack so visitors must authenticate before using protected parts of the app, and eligible accounts must use a real Google account whose email ends exactly in `@gmail.com`. Add a polished, responsive white, blue, and purple glass UI treatment across the existing website, including interactive controls and subtle animations. Preserve and extend the existing application rather than replacing it with a mockup.

## Start here

1. Read `ai/antigravity/WORKFLOW.md` and follow its implementation and handoff process.
2. Read this brief completely.
3. Inspect the current auth, routing, styles, data flows, `.env.example`, and `backend/schema.sql` before choosing an implementation. Relevant existing areas include `frontend/src/pages/LoginPage.jsx` and `backend/supabaseClient.js`; locate the auth provider/context and route guards yourself.
4. Make a short plan, then implement the requested changes in the existing app.

## Authentication requirements

- Provide a clear **Continue with Google** / **Sign in with Google** option using Supabase Auth's Google OAuth integration, in addition to a usable email/password flow if the current app supports it. Do not create a fake Google button or simulate successful sign-in.
- Permit only email addresses whose normalized domain is exactly `gmail.com` (case-insensitive). Reject other domains with a clear message before submitting email/password forms, and validate the actual verified identity after Google OAuth returns. Do not use a loose substring check such as `includes("gmail.com")`.
- Require authentication before users can access protected routes or application data. Preserve existing sign-out and session restoration behavior; show a loading state while restoring a session and redirect unauthenticated visitors to sign-in.
- Apply the Gmail rule consistently to sign-in, account creation, and any OAuth callback/session path. Do not trust a client-side form check alone: ensure protected data and writes are constrained by the authenticated Supabase identity and existing Row Level Security. Do not add a service-role key or other secrets to frontend code.
- Keep current role-based access and navigation working. Inspect current role detection and the SQL auth-user trigger: the schema currently infers staff roles from email suffixes such as `@admin.com`, `@pm.com`, `@civil.com`, `@material.com`, and `@safety.com`. Reconcile this with the Gmail-only rule without silently removing staff access or granting elevated roles based only on user-editable metadata. If staff accounts need explicit allowlisting/configuration or dashboard setup, document the safe required setup instead of inventing credentials.
- Provide useful errors for non-Gmail accounts, failed/cancelled OAuth, invalid credentials, unconfigured Supabase, and pending/loading states. Do not expose internal secrets or raw sensitive server errors.

## Google/Supabase setup and free-tier constraints

- Prefer Supabase Auth with Google OAuth because this project already uses `@supabase/supabase-js`. Keep the implementation compatible with Supabase's no-cost tier where available; do not add a paid auth provider or subscription dependency.
- Application code alone cannot enable Google OAuth for the Supabase project. Document the exact user-side configuration still required: enable Google provider in Supabase, configure Google OAuth client credentials/authorized redirect URI, add the app's local and production redirect URLs, and set any required public environment variables in `.env.example` with placeholders only.
- Never claim Google OAuth is fully operational until those dashboard credentials and redirect URLs are configured. If the current environment lacks credentials, implement the real integration and present an actionable setup error/instructions.
- Gmail-only validation can check the Google-returned email suffix, but note any provider verification/configuration dependency. Do not promise paid email delivery, unlimited quotas, or service availability.

## Visual design requirements

- Establish a coherent, premium-looking light theme using white/off-white surfaces with blue and purple as the main accent colors. Maintain readable contrast and a clear hierarchy.
- Apply a restrained glass effect (translucent surfaces, soft blur where supported, fine borders, gentle shadows) to appropriate cards, navigation, dialogs, forms, and buttons. Keep text and controls legible; provide an opaque/fallback surface where blur is unavailable.
- Add refined hover, focus, pressed, and loading states to buttons and form controls. Use short, subtle transitions and limited decorative motion; respect `prefers-reduced-motion` and do not block interaction with animation.
- Carry the visual system consistently across existing pages, not only the login screen. Reuse/refactor shared styles and components rather than layering conflicting one-off CSS.
- Keep the layout responsive on mobile, tablet, and desktop. Preserve existing workflows, data, routes, and role-specific screens while refreshing presentation.
- Ensure keyboard navigation, visible focus indicators, semantic labels, and accessible error/status messaging.

## Dynamic behavior and data integrity

- Keep the site backed by its existing Supabase/application data flows. Do not replace working pages with static demo content or fake user/project data.
- Ensure auth state changes update protected navigation and page content without requiring a manual refresh. Preserve existing CRUD behavior and loading/empty/error states.
- If any current screen is only a placeholder, improve it only as needed for the requested coherent dynamic experience; do not fabricate data or claim backend behavior that is not implemented.

## Acceptance criteria

- A visitor is directed to authentication before protected application pages/data are available; an authenticated session restores correctly and sign-out returns to the protected-route gate.
- Email/password sign-in and registration reject non-`@gmail.com` addresses with a clear message, and accept valid Gmail-shaped addresses through the real configured auth flow.
- Google OAuth is wired through Supabase, and the returned account is checked so non-`@gmail.com` identities cannot enter protected app routes.
- Existing roles, route behavior, and Supabase data operations remain intact; security-sensitive behavior is not based solely on frontend checks or editable role metadata.
- The website uses a consistent responsive white/blue/purple glass visual system with polished button states and subtle accessible motion.
- The required external Supabase/Google setup is documented with exact steps and no secrets.
- The completion report distinguishes implemented code from dashboard setup that still requires the project owner.

## Checks

Review the final diff and run the repository's available checks (`npm run build` and `npm run lint`) if the environment permits. Fix issues found. If a check cannot run, explain why. Do not claim unrun checks passed. Do not use real credentials in source files.

## Prompt to give Antigravity

```text
Read and follow ai/antigravity/WORKFLOW.md. Then read ai/chatgpt/ANTIGRAVITY_TASK_GMAIL_AUTH_GLASS_UI.md completely and implement that task in the existing InfraTrack app. Inspect the current auth, route guards, role system, Supabase schema/RLS, and shared styles before editing. Preserve existing behavior and user data. Implement real Supabase Google OAuth with exact @gmail.com enforcement, keep role access secure, and apply the responsive white/blue/purple glass design with subtle accessible button animations across the current site. Document any Google/Supabase dashboard setup the owner must complete. Run the listed checks where possible and report changed files, check results, and any setup or remaining work. Do not use fake auth, mock data, or secrets.
```
