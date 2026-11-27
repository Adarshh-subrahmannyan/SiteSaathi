# SiteSaathi --- Product and UI Design

## Design direction

SiteSaathi should feel like a dependable field tool, not a complex
enterprise ERP.

-   Calm, minimal first impression.
-   Friendly and approachable language.
-   Dark charcoal/navy base with restrained accents.
-   Compact information density for busy site supervisors.
-   Mostly square surfaces with subtle rounding.
-   Mobile-first interaction and efficient desktop layout.
-   Cards only where they clarify information.

## Color direction

  Token              Suggested value   Use
  ------------------ ----------------- ---------------------
  Background         `#101820`         Main background
  Surface            `#18232D`         Panels
  Elevated surface   `#202E39`         Menus and overlays
  Primary text       `#F4F7F9`         Main content
  Secondary text     `#A8B5BF`         Metadata
  Primary accent     `#72D6B0`         Main action
  Info accent        `#7FB7E8`         Neutral information
  Warning            `#E8B86D`         Needs review
  Danger             `#E47D7D`         Error/dispute

Always pair status colors with text labels or icons.

## Typography

Use Inter or a similar legible sans-serif for English. Use
Unicode-compatible fonts such as Noto Sans Malayalam and Noto Sans
Devanagari for localized text, with suitable fallbacks.

-   Page title: 24--28 px, semibold.
-   Section title: 18--20 px, semibold.
-   Body: 14--16 px.
-   Metadata: 12--13 px.
-   Buttons and labels: 14--15 px, medium.

Test Malayalam and Hindi glyph rendering on target browsers and devices.

## Layout and spacing

-   4 px base spacing unit.
-   Common panel padding: 16--20 px.
-   Compact list row: 12--16 px vertical padding.
-   Corner radius: 6--10 px.
-   Avoid excessive shadows, gradients, and nested cards.
-   Use comfortable mobile touch targets.

## Navigation

### Mobile bottom navigation

1.  Home
2.  Timeline
3.  Capture
4.  Ask
5.  Evidence

Make Capture prominent without obscuring navigation.

### Desktop

Use a compact sidebar or top navigation. Keep the selected site visible.

## Core screens

### Authentication

-   SiteSaathi wordmark and concise value proposition.
-   Email/password fields.
-   Sign in and create account paths.
-   Password visibility toggle and forgot password.
-   Clear validation and error states.
-   Avoid revealing whether an arbitrary email address has an account.

### Home dashboard

-   Selected site and site switcher.
-   Prominent voice capture action.
-   Today's summary.
-   Recent timeline updates.
-   Items awaiting confirmation.
-   Recent evidence uploads.
-   No fabricated metrics or progress.

### Voice capture

-   Selected site.
-   Microphone permission requested only after user action.
-   Recording state and elapsed time.
-   Stop/cancel controls.
-   Upload and processing progress.
-   Permission, network, and unsupported-format errors.

After processing, show the transcript and extracted fields for review.

### Review and confirmation

-   Original transcript.
-   Candidate event type and extracted values.
-   Missing/uncertain information.
-   Linked evidence.
-   Edit, confirm, and dispute actions.

Never label an AI suggestion as confirmed before explicit human action.

### Site timeline

-   Reverse chronological feed.
-   Date and author.
-   Event category and summary.
-   Evidence links and count.
-   Text status labels.
-   Filters for date, event type, author, and status.

### Ask Your Site

-   Simple question input.
-   Suggested questions based on available records.
-   Answer with linked source records.
-   Explicit "not found in site records" state.
-   Distinguish reported from confirmed information.

### Evidence library

-   Filter photos, audio, documents, and delivery slips.
-   Show upload date, uploader, site, and linked event.
-   Preview supported files.
-   Restrict access to authorized site members.

## Accessibility and interaction

-   Keyboard navigation and visible focus.
-   Labels associated with form controls.
-   Accessible names for icon-only controls.
-   Adequate contrast.
-   Clear error messages.
-   Recording state must not rely on sound alone.
-   No clipped multilingual text.

## Interface language

Prefer simple labels: - "Record site update" - "Review transcript" -
"Needs confirmation" - "Evidence attached" - "Disputed" - "Not found in
site records"

## Trust rules

A reported update is not automatically verified. An attached document
does not automatically prove every field in an event. "Confirmed" means
an authorized person confirmed the entry; it does not mean the system
independently verified physical work. Every AI-generated field must be
editable before confirmation.
