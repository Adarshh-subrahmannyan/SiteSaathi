# SiteSaathi --- Implementation Plan

## Objective

Build a working hackathon MVP demonstrating voice-first updates,
evidence-linked records, authenticated access, and grounded retrieval.
Prioritize a reliable end-to-end flow over feature breadth.

## Phase 0 --- Foundation

-   [ ] Create public/private GitHub repository as required.
-   [ ] Initialize Next.js, TypeScript, and Tailwind.
-   [ ] Add linting and environment validation.
-   [ ] Add `.gitignore` and `.env.example`.
-   [ ] Add Dockerfile and Compose.
-   [ ] Verify local install and build.

**Exit:** app starts locally and in Docker.

## Phase 1 --- Supabase and authentication

-   [ ] Create Supabase project.
-   [ ] Configure email/password authentication.
-   [ ] Create profiles and site membership tables.
-   [ ] Implement registration, login, logout, and session persistence.
-   [ ] Protect routes.
-   [ ] Enable RLS and test isolation.
-   [ ] Create evaluator account with synthetic data.

**Exit:** separate test users cannot read or modify each other's site
records.

## Phase 2 --- Core site workflow

-   [ ] Site creation/listing.
-   [ ] Dashboard.
-   [ ] Site timeline.
-   [ ] Manual daily update.
-   [ ] Reported/documented/confirmed/disputed statuses.
-   [ ] Creator and timestamps.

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

-   [ ] Site-scoped record retrieval.
-   [ ] Keyword search.
-   [ ] Send only retrieved authorized context to Gemini.
-   [ ] Return answers with real source links.
-   [ ] Handle insufficient evidence.

**Exit:** answers are grounded in existing site records.

## Phase 6 --- Deployment and evaluation

-   [ ] Deploy app/API to Vercel.
-   [ ] Configure secrets privately in Vercel.
-   [ ] Configure Supabase production redirect URLs.
-   [ ] Implement Docker-to-hosted-backend connection.
-   [ ] Test `docker compose up --build` from a clean machine.
-   [ ] Test evaluator sign-up and supplied account.
-   [ ] Publish repository and hosted URL.
-   [ ] Prepare demo video and pitch deck.

**Exit:** evaluator can follow documented steps, sign in, and complete
the core workflow without supplying private API keys.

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
