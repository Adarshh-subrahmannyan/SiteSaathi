# SiteSaathi

**Voice-first, evidence-based site memory for small residential
construction teams.**

SiteSaathi helps contractors and site supervisors capture daily
construction updates, retrieve past decisions, and connect each record
to supporting evidence.

## Problem

Construction-site information is often scattered across verbal updates,
WhatsApp messages, notebooks, phone galleries, and delivery slips.
SiteSaathi makes those records searchable while distinguishing reported
information from documented, confirmed, or disputed information.

## MVP scope

-   Email/password registration and login with Supabase Auth.
-   Contractor and site-supervisor roles and site membership.
-   Site dashboard and daily timeline.
-   Voice recording and authenticated audio upload.
-   Gemini-assisted transcription/understanding and structured
    extraction, after verifying the selected model's audio capabilities
    and language performance.
-   Human review/edit/confirmation before extracted facts become
    confirmed records.
-   Photo and document uploads to private Supabase Storage.
-   Search and question answering grounded in retrieved site records.
-   Evidence statuses: `reported`, `documented`, `confirmed`,
    `disputed`.

## Stack

  Area                              Technology
  --------------------------------- ------------------------------
  Web app                           Next.js, React, TypeScript
  Styling                           Tailwind CSS
  Authentication/database/storage   Supabase
  AI                                Gemini API, server-side only
  Hosting                           Vercel
  Local packaging                   Docker Compose

## Proposed repository structure

``` text
sitesaathi/
├── src/
│   ├── app/
│   ├── components/
│   └── lib/
├── public/
├── supabase/
│   ├── migrations/
│   └── tests/
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── .gitignore
├── README.md
├── architecture.md
├── agents.md
├── plan.md
└── design.md
```

## Local development

1.  Install Node.js 22 LTS, npm, and Docker (Docker is only needed for the
    container workflow).
2.  Clone the repository.
3.  Run `npm ci`.
4.  Start the application with `npm run dev`.
5.  Open <http://localhost:3000>.

The app's login/setup pages render without cloud credentials; protected site
pages remain locked until Supabase is configured. Use the following commands
to check the code:

```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

`npm run start` serves the production build on <http://localhost:3000>.

## Supabase setup

Phase 1 includes email/password authentication, server-managed sessions, and
the initial profile, organization, and site-membership schema. Cloud-backed
sign-in and protected routes remain unavailable until a Supabase project is
configured.

1. Create a Supabase project and enable email/password sign-in.
2. Set the project Site URL to `APP_URL` and allow `${APP_URL}/auth/callback`
   as an authentication redirect URL. For local development, use
   `http://localhost:3000` and `http://localhost:3000/auth/callback`.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `APP_URL`.
4. Link the Supabase CLI to the project and apply migrations:

   ```bash
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

5. To run the isolation tests against a local Supabase stack, start the stack
   with Docker and run `npx supabase test db`.

The application uses the publishable key with user sessions and RLS. It does
not require `SUPABASE_SECRET_KEY` for sign-in or site access. Do not pass an
admin/service key to browser code.

## Environment variables

Copy `.env.example` to `.env.local` only when configuring the integrations.
The values are optional for the Phase 0 app shell. Supabase URL and publishable
key must be supplied together. `APP_URL` is required for production auth
callbacks and defaults to `http://localhost:3000` during development.

``` env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
APP_URL=
SUPABASE_SECRET_KEY=
GEMINI_API_KEY=
```

Only the Supabase URL and publishable key are public client configuration.
`SUPABASE_SECRET_KEY` and `GEMINI_API_KEY` are server-only. Never put secret
values in `NEXT_PUBLIC_*` variables or commit `.env`, `.env.local`, database
passwords, Gemini keys, or Supabase secret keys. `.env.example` contains blank
placeholders only. Private environment files are also excluded from the Docker
build context.

## Docker and evaluators

Build and run the local Next.js app shell:

``` bash
docker compose up --build
```

Open <http://localhost:3000>. The container runs the local Next.js app; cloud
authentication and database access work only when a Supabase project is
configured. Evidence storage and AI processing are not implemented yet.
Docker does not provide cloud credentials. The eventual evaluator flow must
follow the hosted-backend architecture described in `architecture.md`; do not
claim cloud features work until that integration is configured.

Provide a hosted URL and a dedicated evaluator account with synthetic data
when deployment and evaluator setup are implemented.

## Security checklist

-   [ ] No secrets in Git history.
-   [ ] Server routes verify the user's Supabase session.
-   [ ] RLS is enabled on all user/site-owned tables.
-   [ ] Site membership is checked for every site-scoped operation.
-   [ ] Private Storage access is authorized.
-   [ ] Upload type and size limits are enforced.
-   [ ] Gemini requests are rate-limited.
-   [ ] Evaluator data is synthetic.
-   [ ] Errors do not expose secrets or private records.

## Status

Phase 0 provides the responsive application foundation. Authentication and
site-specific functionality are added in later phases. Update this status as
implementation is completed and tested.
# SiteSaathi
