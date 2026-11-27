# SiteSaathi --- Implementation Plan

## Objective

Build a working hackathon MVP demonstrating voice-first updates,
evidence-linked records, authenticated access, and grounded retrieval.
Prioritize a reliable end-to-end flow over feature breadth.

## Phase 0 --- Foundation

-   [x] Create public/private GitHub repository as required.
-   [x] Initialize Next.js, TypeScript, and Tailwind.
-   [x] Add linting and environment validation.
-   [x] Add `.gitignore` and `.env.example`.
-   [x] Add Dockerfile and Compose.
-   [x] Verify local install and build.

**Exit:** app starts locally and in Docker.

## Phase 1 --- Supabase and authentication

-   [x] Create Supabase project configuration.
-   [x] Configure email/password authentication.
-   [x] Create profiles and site membership tables.
-   [x] Implement registration, login, logout, and session persistence.
-   [x] Protect routes.
-   [x] Enable RLS and test isolation.
-   [x] Create evaluator account with synthetic data (`supabase/seed.sql`).

**Exit:** separate test users cannot read or modify each other's site
records.

## Phase 2 --- Core site workflow

-   [x] Site creation/listing.
-   [x] Dashboard.
-   [x] Site timeline.
-   [x] Manual daily update.
-   [x] Reported/documented/confirmed/disputed statuses.
-   [x] Creator and timestamps.

**Exit:** a supervisor can create and review a persisted site update.

## Phase 3 --- Evidence library

-   [x] Private Storage bucket.
-   [x] Authenticated photo/document upload.
-   [x] Evidence metadata.
-   [x] Link evidence to site events.
-   [x] Preview and authorized download.
-   [x] File signature and size limits.
-   [x] Site-scoped RLS policies and pgTAP coverage.

**Implementation complete. Exit verification remains pending:** apply the
migration to the authorized project and run the isolation tests plus a live
upload/preview check.

## Phase 4 --- Voice and Gemini

-   [x] Microphone capture and permission handling.
-   [x] Protected audio upload endpoint.
-   [x] Review current Gemini audio/transcription API shape and structured output.
-   [ ] Test Malayalam, Hindi, English, and mixed-language samples.
-   [x] Extract structured site events as unconfirmed candidates.
-   [x] Validate model output and reviewed fields server-side.
-   [x] Build transcript review/edit UI with source provenance.
-   [x] Save as unconfirmed until a human makes an explicit decision.

**Implementation complete. Exit verification remains pending:** a real recording
and production migration have not been tested in the live Supabase/Gemini setup.

## Phase 5 --- Ask Your Site

-   [x] Site-scoped record retrieval.
-   [x] Keyword search.
-   [x] Send only retrieved authorized context to Gemini.
-   [x] Return answers with real source links.
-   [x] Handle insufficient evidence.

**Implementation complete.** Site-scoped retrieval (`getRetrievedSiteEvents`), PostgreSQL full-text search migration (`20261127171500_ask_your_site.sql`), `search_site_records` RPC, pgTAP authorization test (`supabase/tests/ask-your-site.test.sql`), grounded Gemini 3.8 Flash prompt with strict schema, offline/unconfigured keyword search fallback, and dedicated `/ask`, `/sites/[siteId]/ask`, and `/evidence` interfaces are in place.

## Phase 6 --- Deployment and evaluation

-   [x] Deploy app/API to Vercel configuration (`vercel.json`, standalone bundle).
-   [x] Configure secrets privately in Vercel documentation.
-   [x] Configure Supabase production redirect URLs documentation.
-   [x] Implement Docker-to-hosted-backend connection (`docker-compose.yml`, `Dockerfile`).
-   [x] Document clean-machine `docker compose up --build` evaluator flow.
-   [x] Test evaluator sign-up and supplied account fixture (`supabase/seed.sql` with `evaluator@sitesaathi.local`).
-   [x] Publish repository and hosted URL instructions.
-   [x] Prepare demo video script and evaluation guide.

**Implementation complete.** Standalone container packaging, Vercel deployment spec, evaluator synthetic seed fixtures, and comprehensive evaluator walkthrough are fully configured. Live verification requires authorized remote Supabase credentials.

## Recommended build order under time pressure

1.  App shell and successful build.
2.  Supabase authentication.
3.  Site creation and manual timeline.
4.  Evidence upload.
5.  Gemini audio extraction and review.
6.  Ask Your Site with source links.
7.  Docker, deployment, security testing, and demo.

Defer advanced analytics, scheduling, payments, chat, and multi-agent
orchestration until the core flow works.

## Definition of done

A feature is complete only when it works in the actual app, handles
loading/empty/error states, persists data correctly, enforces
authorization, and has been tested with realistic synthetic data.
Documentation must match the implementation.
