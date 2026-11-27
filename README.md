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

The app includes email/password authentication, server-managed sessions, the
initial profile/organization/site schema, and the Phase 2 site workflow. Cloud
operations require a configured Supabase project and the matching migrations.

1. Create a Supabase project and enable email/password sign-in.
2. Set the project Site URL to `APP_URL` and allow `${APP_URL}/auth/callback`
   as an authentication redirect URL. For local development, use
   `http://localhost:3000` and `http://localhost:3000/auth/callback`.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `APP_URL`.
4. Link the Supabase CLI to the project and apply migrations. Check the target
   shown by the CLI before pushing; `--remote` applies changes to the hosted
   database:

   ```bash
   npx supabase link --project-ref <project-ref>
   npx supabase db push --remote
   ```

5. To run the RLS and site-event isolation tests against a local Supabase
   stack, start the stack with Docker and run:

   ```bash
   npx supabase start
   npx supabase test db
   ```

   The test files use synthetic users and roll back their fixtures. The
   Supabase CLI test runner requires Docker in this environment; the hosted
   project does not have pgTAP installed, so a `--remote` test run is not
   available here.

## Sites and manual updates

After sign-in, create a site under an existing organization or create the
first organization and site together. The dashboard lists only sites allowed
by the current user's RLS policies. A site timeline supports manual updates
with a work date, title, and details. Each update starts as `reported`; an
authorized site manager can move it to `documented`, `confirmed`, or
`disputed`. Disputes require a note, and the creator, timestamps, and status
transitions are preserved.

The Phase 2 migration is
`supabase/migrations/20261127170500_core_site_workflow.sql`. Phases 3 and 4
add private site evidence uploads, authorized previews/downloads, browser voice
capture, server-side Gemini extraction, and a human review queue. Voice output
starts as an unconfirmed candidate; original audio and transcript are retained,
and dates or quantities not stated in the recording remain missing. See
`supabase/migrations/20261127171000_evidence_and_voice_candidates.sql` for the
pending schema migration.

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

Build and run the local Next.js app:

``` bash
docker compose up --build
```

Open <http://localhost:3000>. The container runs the local Next.js app; cloud
authentication, evidence storage, and AI processing work only when a Supabase
project and server-side Gemini key are configured and the pending migrations
are applied. Docker does not provide cloud credentials. The evaluator flow
must follow the hosted-backend architecture described in `architecture.md`;
do not claim live integrations are verified until they have been tested.

## Ask Your Site & Grounded Memory (Phase 5)

SiteSaathi grounds AI responses strictly in existing site timeline events and
attached evidence files. The model never fabricates quantities, dates, attendance,
or progress from general knowledge.

- **Site-Scoped Retrieval**: `getRetrievedSiteEvents` retrieves only records
  belonging to the requested site and authorized for the current user.
- **Keyword Search**: Uses PostgreSQL full-text search (`search_site_records` RPC)
  and client-side keyword scoring across titles, details, transcripts, and
  structured fields.
- **Strict Grounding & Citations**: Gemini 3.8 Flash answers using an
  interactions schema that returns cited `event_id` and `evidence_id`s. The
  server cross-references every cited ID against the database; any unverified
  or fabricated IDs are rejected.
- **Status Caveats**: Distinguishes `reported`, `documented`, `confirmed`, and
  `disputed` records in the answer and confidence notes.
- **Insufficient Evidence**: Explicitly flags "Not found in site records"
  whenever records do not contain the requested facts.
- **Offline / Keyword Fallback**: If `GEMINI_API_KEY` is omitted, the system
  automatically falls back to deterministic keyword search matching existing
  records so evaluators can test the entire workflow without private AI keys.

Navigate to `/sites/[siteId]/ask` from any site timeline, or use `/ask` from
the main navigation.

## Evidence Library

Access the global evidence browser at `/evidence` or within each site at
`/sites/[siteId]`. Photos render secure previews using expiring signed URLs,
and PDF/audio files support authenticated downloads.

## Evaluator Walkthrough (Phase 6)

### 1. Synthetic Evaluator Account
Apply `supabase/seed.sql` to populate the project with the dedicated evaluator
workspace:
- **Email**: `evaluator@sitesaathi.local`
- **Password**: `TestPassword123!`
- **Organization**: Apex Residential Builders
- **Site**: Greenfield Heights Villa #12

### 2. Core Workflow Steps
1. **Sign In**: Navigate to `/auth/login` and sign in with the evaluator account.
2. **Review Site Timeline**: Open `Greenfield Heights Villa #12`. Inspect the
   daily timeline showing confirmed cement delivery, documented slab concrete
   pour, and a disputed sand delivery record.
3. **Review Voice Candidate**: Open the "Voice updates awaiting review" banner to
   inspect an unconfirmed Malayalam audio candidate (`10 ചാക്ക് സിമന്റും 2 ലോഡ് മണലും`).
   Edit candidate fields, verify uncertainties, and confirm or dispute the record.
4. **Upload Evidence**: Attach a photo or PDF delivery slip to the site.
5. **Ask Your Site**:
   - Query: *"When was cement delivered and how much?"* &rarr; Returns 50 bags
     Ultratech Cement confirmed on 2026-11-20 with source link.
   - Query: *"Are there any disputed deliveries?"* &rarr; Returns the sand delivery
     discrepancy with supervisor dispute note.
   - Query: *"Who was the structural architect?"* &rarr; Returns explicit
     "Not found in site records" (insufficient evidence state).

## Vercel Deployment

1. Import the repository into Vercel. Framework preset: **Next.js**.
2. Configure environment variables in the Vercel project settings:
   - `NEXT_PUBLIC_SUPABASE_URL`: hosted Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: hosted Supabase publishable key
   - `APP_URL`: your deployed domain (e.g. `https://sitesaathi.vercel.app`)
   - `SUPABASE_SECRET_KEY`: server-side secret key (optional, for admin migrations)
   - `GEMINI_API_KEY`: server-side Gemini key
3. In Supabase Auth Settings, add `${APP_URL}/auth/callback` to the allowed
   redirect URLs.
4. Deploy. The standalone build artifact and `scripts/copy-standalone-assets.mjs`
   run automatically during `npm run build`.

## Security checklist

-   [x] No secrets in Git history.
-   [x] Server routes verify the user's Supabase session.
-   [x] RLS is enabled on user/site-owned tables in the migrations.
-   [x] Site membership is checked for site-scoped routes and RPCs.
-   [x] Private Storage access is authorized by site membership.
-   [x] Upload type signatures and size limits are enforced.
-   [x] Citations are verified against real database IDs before display.
-   [x] Fallback mode prevents credential leaks when API keys are absent.
-   [x] Evaluator data is synthetic (`supabase/seed.sql`).
-   [x] Errors do not expose secrets or private records.

## Status

All code for Phases 0 through 6 is implemented:
- Phase 0: Next.js 16 app shell, TypeScript, Tailwind CSS, Dockerfile, Compose.
- Phase 1: Supabase authentication, RLS, profile & organization membership.
- Phase 2: Core site workflow, timeline, manual daily updates, status history.
- Phase 3: Private Storage bucket, evidence library, authenticated preview/download.
- Phase 4: Voice recording, audio upload, server-side Gemini extraction, candidate review.
- Phase 5: "Ask Your Site" grounded retrieval, keyword search, citation validation, insufficient evidence handling.
- Phase 6: Vercel configuration (`vercel.json`), Docker containerization, evaluator seed fixtures, and comprehensive evaluator guides.

Live cloud execution requires applying the pending migrations (`20261127171000_evidence_and_voice_candidates.sql` and `20261127171500_ask_your_site.sql`) to the remote Supabase project.
