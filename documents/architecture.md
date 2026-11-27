# SiteSaathi --- Architecture

## Goals

-   Build a working voice-first construction-site record system.
-   Keep cloud credentials out of browser code and public GitHub.
-   Authenticate users and authorize every site-level operation.
-   Preserve source evidence and AI extraction provenance.
-   Support Vercel hosting and Docker Compose packaging.

## Logical architecture

``` text
Docker-started web client / Browser
             |
             | HTTPS + authenticated session
             v
     Hosted Next.js app and API (Vercel)
             |
       +-----+----------+
       |        |       |
       v        v       v
   Supabase  Supabase  Gemini API
     Auth    DB + RLS  (server only)
                |
                v
          Supabase Storage
```

### Evaluator deployment model

The recommended evaluator experience is a Docker-started client
connected to the deployed SiteSaathi backend. The deployed server holds
Gemini credentials. Evaluators do not receive private credentials.

If Docker instead runs the complete Next.js app locally, it still needs
public Supabase client configuration and a reachable hosted AI endpoint.
A container cannot call a private cloud project without a configured
endpoint and authentication. The final Compose file and README must
accurately describe the implemented approach.

## Authentication flow

1.  User registers or signs in using Supabase Auth.
2.  Supabase issues a session.
3.  The Next.js server stores and refreshes the session using secure auth
    cookies.
4.  The request proxy verifies the user before serving protected pages.
5.  Server actions use the authenticated session for Supabase requests.
6.  RLS and site-membership checks enforce data access independently of the UI.

The browser uses only the Supabase publishable key. Secret/service keys are
never required for normal user authentication or site-scoped queries.

## Voice capture flow

1.  User selects a site and records an update.
2.  Browser captures audio after microphone permission.
3.  Client uploads audio to an authenticated server endpoint.
4.  Server validates session, site membership, file type, size, and
    duration.
5.  Original audio is stored in a private Supabase Storage bucket.
6.  Server calls the selected Gemini audio/transcription workflow.
7.  Model returns transcript and candidate structured fields.
8.  Candidate extraction is saved as unconfirmed.
9.  User reviews, edits, and confirms or rejects it.
10. Confirmed records retain links to the transcript and original
    evidence.

The server validates Gemini's structured output before it stores a candidate.
The current model/API has not been exercised with the live project key. Test
Malayalam, Hindi, English, and code-switched site recordings before claiming
reliable support.

## Evidence flow

Files are uploaded to the private `site-evidence` Storage bucket. Metadata
records uploader, site, timestamp, file type, storage path, and linked event.
Authenticated routes authorize previews and downloads through site membership.
Voice candidates retain the original audio, source transcript, extracted
fields, uncertainties, and review provenance. A photo does not automatically
prove an exact quantity or completion status.

## Ask Your Site flow

1.  Authenticate user and verify membership.
2.  Retrieve relevant records from the requested site.
3.  Send only authorized retrieved context to Gemini.
4.  Return an answer with real database record references.
5.  If evidence is insufficient, say so.

The model must not answer site-specific questions from general knowledge
as if they were site facts.

## Initial data model

  Table                    Purpose
  ------------------------ ------------------------------------
  `profiles`               User profile
  `organizations`          Contractor/company workspace
  `organization_members`   Organization roles
  `sites`                  Construction sites
  `site_members`           Site access
  `site_events`            Structured updates and facts
  `transcripts`            Transcript and extraction metadata
  `evidence`               File metadata and storage paths
  `evidence`               Private file metadata and event links
  `voice_candidates`       Unconfirmed AI extraction and human review history
  `event_status_history`   Confirmation/dispute history

Suggested statuses: `reported`, `documented`, `confirmed`, `disputed`.
These statuses are distinct; a documented record can still be disputed.

### Initial access rules

- Contractors and organization admins can view the organization's sites.
- Site supervisors and members can access only sites where they have a
  `site_members` row.
- Authenticated site members can create reported site events in sites they
  can access. Site managers can change event status through a server-side
  function that writes an append-only status history entry.
- Contractors/admins and assigned site supervisors can manage membership for
  their authorized sites.
- Users can read and update only their own profile.
- `profiles`, `organizations`, `organization_members`, `sites`, and
  `site_members` have RLS enabled. Security-definer helper functions use an
  empty search path and compare against `auth.uid()`.
- New auth users receive a profile row. A new organization creator receives
  the initial contractor membership.

## Security

-   Enable RLS on all tables containing user/site data.
-   Scope reads and writes by organization/site membership.
-   Verify sessions on every protected API route.
-   Keep Gemini and Supabase secret keys server-side.
-   Never put secret keys in `NEXT_PUBLIC_*` variables.
-   Use private buckets and authenticated access or expiring signed
    URLs.
-   Enforce upload limits, rate limits, and request validation.
-   Use synthetic data in evaluator accounts.

## Resolved architecture decisions

-   **Model**: Gemini 3.8 Flash (`gemini-3.8-flash`) via the modern Interactions
    API (`/v1beta/interactions`) with structured output JSON schemas for both
    voice extraction and grounded memory Q&A.
-   **Fallback**: Deterministic site keyword search fallback when
    `GEMINI_API_KEY` is omitted or temporarily unreachable.
-   **Deployment**: Next.js standalone output packaged into Docker Alpine
    runner, configured for local Docker Compose and Vercel cloud deployment.
-   **Isolation**: Every site query and search RPC verifies site membership
    using `public.can_access_site()`. All citations are checked server-side
    against actual database IDs before returning answers.

