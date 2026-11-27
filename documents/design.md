# SiteSaathi — Product and UI Design

Researched against current (2026) UI pattern libraries before writing this: dark-mode
field-ops dashboards on Dribbble, the ElevenLabs UI / shadcn voice-recording components,
shadcn + Framer Motion onboarding blocks, and badge/status-indicator research from
Baymard and SaaSFrame. Specific references are called out inline so Claude Code (or a
human) can go look at the real thing, not just read a description of it.

## Design direction

SiteSaathi should feel like a dependable field tool, not a complex enterprise ERP —
closer to the dark, data-dense "field ops" dashboards now common for logistics and
fleet software (see Dribbble's field-service and EV-fleet-ops dashboard work, e.g.
dribbble.com/uxisaac and dribbble.com/royal_parvej) than to a generic SaaS admin panel.

- Calm, minimal first impression.
- Friendly and approachable language.
- Dark charcoal/navy base with restrained accents.
- Compact information density for busy site supervisors.
- Mostly square surfaces with subtle rounding.
- Mobile-first interaction and efficient desktop layout.
- Cards only where they clarify information.
- Motion is used to communicate state (recording, processing, confirmed, disputed),
  never as decoration. If reduced motion is on, every animation below still has to
  degrade to an instant, static equivalent — see **Motion and effects**.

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

Always pair status colors with text labels or icons — never color alone (this also
keeps the app usable for colorblind supervisors and under direct sunlight, where hue
is hard to judge).

## Typography

Use Inter or a similar legible sans-serif for English. Use Unicode-compatible fonts
such as Noto Sans Malayalam and Noto Sans Devanagari for localized text, with suitable
fallbacks.

- Page title: 24–28 px, semibold.
- Section title: 18–20 px, semibold.
- Body: 14–16 px.
- Metadata: 12–13 px.
- Buttons and labels: 14–15 px, medium.

Test Malayalam and Hindi glyph rendering on target browsers and devices.

## Layout and spacing

- 4 px base spacing unit.
- Common panel padding: 16–20 px.
- Compact list row: 12–16 px vertical padding.
- Corner radius: 6–10 px.
- Avoid excessive shadows, gradients, and nested cards.
- Use comfortable mobile touch targets (44×44 px minimum).

## Component stack (for Claude Code)

- **Tailwind CSS** for all layout and spacing — already in the stack.
- **shadcn/ui** (Radix-based) for buttons, inputs, dialogs, dropdowns, and the
  bottom-nav/tab primitives. It's accessible by default and every component is copied
  into the repo as editable source, not a black-box dependency — a good fit for a team
  iterating fast with an AI pair.
- **Motion (formerly Framer Motion)** for the entrance, exit, and state transitions
  described below. Keep shadcn components for structure and accessibility; use Motion
  only for the animation layer on top, per the "shadcn owns structure, Motion owns
  behavior" split that's become the standard pairing in the shadcn ecosystem.
- Optional, if the voice-recording UI needs to move faster than building it by hand:
  the **ElevenLabs UI** library (installable through the shadcn CLI) ships a
  `VoiceButton` component with exactly the five states SiteSaathi needs — idle,
  recording, processing, success, error — with a live waveform built in. Worth
  evaluating before hand-rolling the waveform.

## Motion and effects

Three tiers, so "attractive effects" stays purposeful rather than decorative:

**Always**
- Smooth fade/slide on page and panel transitions (150–250 ms, ease-out).
- Button press feedback (scale 0.97, instant).
- Visible focus rings for keyboard and screen-reader users.
- A pulsing recording indicator while the mic is live.

**Sometimes, for specific moments**
- A real-time waveform during voice capture (see **Voice capture**, below) — this is
  the single highest-value animation in the app, since it's the main proof to the user
  that recording is actually happening.
- A short step-progress bar with animated width on the sign-up wizard (the pattern
  shadcn/Motion onboarding blocks call "animated steps" — a progress bar that animates
  its width, and step dots that animate between active/inactive).
  state).
- A one-time "settle" animation (scale up then down, ~200ms) when a record moves to
  `confirmed` — a small reward for the person who just did the trust-building work of
  reviewing it.
- A single gentle shake (not a loop) when a record is marked `disputed`, paired with
  the color and icon change — motion reinforces the state change once, then stops.

**Avoid**
- Heavy 3D, parallax, or particle backgrounds.
- Looping or continuous animation on anything that isn't actively in progress (no
  perpetual shimmer on a static card).
- Anything that doesn't degrade cleanly under `prefers-reduced-motion: reduce` — when
  that's set, cut every transition above to an instant state change with no easing.

## Navigation

### Mobile bottom navigation

1. Home
2. Timeline
3. Capture
4. Ask
5. Evidence

Make Capture prominent (raised pill or filled circle, slightly larger than its
siblings) without obscuring navigation — a pattern borrowed from field-service and
delivery apps where one action (new job, new delivery, new entry) dominates the tab
bar.

### Desktop

Use a compact sidebar or top navigation. Keep the selected site visible.

## Core screens

### Authentication

The current baseline (email/password fields, sign-in/create-account paths, password
visibility toggle, forgot password, validation states, no account-enumeration leaks)
stays. On top of it:

- Give the auth screen a visual identity, not just a centered form: a subtle dark
  textured or gradient panel (a blueprint-grid or construction-plan motif works with
  the brand and is distinct from generic SaaS auth pages) alongside or behind the
  form, in the two-column "branding panel + form" layout common to shadcn sign-up
  templates.
- Animate the form in with a single fade/slide on load (200 ms) — not per-field.
- Inline validation appears under the field as soon as it's resolved, with a
  height-animated error message (expand/collapse), not a layout jump.
- Keep the primary action full-width and sticky above the keyboard on mobile.

### Sign-up (recommended: short multi-step flow)

A single long form doesn't fit the role + site-membership model well. Use a 3-step
wizard, the pattern shadcn/Motion onboarding blocks implement as "animated steps":

1. **Account** — name, email, password.
2. **Role** — contractor or site supervisor (two large selectable cards, not a
   dropdown — this is a one-time, important choice and deserves visual weight).
3. **Site** — create a new site, or join one with an invite code.

Rules that make a multi-step flow actually pleasant instead of annoying:
- Show the total step count up front ("Step 2 of 3"), with an animated progress bar.
- Validate each step before advancing — nobody should reach step 3 to learn step 1's
  email was invalid.
- Persist entered values if the person goes back.
- Transition between steps with a directional slide (forward = slide left, back =
  slide right), ~200–300 ms — this is the one place a slightly more expressive
  animation earns its keep, since it reinforces "forward progress" on a flow that
  could otherwise feel like a wall of forms.

### Home dashboard

- Selected site and site switcher.
- Prominent voice capture action.
- Today's summary.
- Recent timeline updates.
- Items awaiting confirmation.
- Recent evidence uploads.
- No fabricated metrics or progress.

### Voice capture

- Selected site.
- Microphone permission requested only after user action.
- Recording state and elapsed time, with a live waveform (bars reacting to input
  level) rather than a static spinner — this is the strongest affordance that
  recording is live, and is standard across voice-first apps (voice memo apps, AI
  meeting-note tools, and voice-agent UI kits all lead with the waveform).
- Stop/cancel controls.
- Upload and processing progress, shown as the same component changing state
  (recording → processing → success/error), not a different screen — fewer jarring
  transitions.
- Permission, network, and unsupported-format errors.

After processing, show the transcript and extracted fields for review.

### Review and confirmation

- Original transcript.
- Candidate event type and extracted values.
- Missing/uncertain information.
- Linked evidence.
- Edit, confirm, and dispute actions.

Never label an AI suggestion as confirmed before explicit human action.

### Site timeline

- Reverse chronological feed.
- Date and author.
- Event category and summary.
- Evidence links and count.
- Text status labels.
- Filters for date, event type, author, and status.

### Ask Your Site

- Simple question input.
- Suggested questions based on available records.
- Answer with linked source records.
- Explicit "not found in site records" state.
- Distinguish reported from confirmed information.

### Evidence library

- Filter photos, audio, documents, and delivery slips.
- Show upload date, uploader, site, and linked event.
- Preview supported files.
- Restrict access to authorized site members.

## Evidence status — visual language

This is the single most important piece of UI in the product: it's the whole trust
model made visible. Status-indicator research (SaaSFrame, Baymard) agrees on two
points worth following here: (1) separate "what this is" (category) from "how much to
trust it" (status) visually, never merge them into one tag, and (2) a status label
should tell people what to do next, not just name a state.

| Status | Meaning | Color token | Treatment |
| --- | --- | --- | --- |
| Reported | Said on site, not checked | Info `#7FB7E8` | Outlined badge, no motion |
| Documented | Has a photo or slip attached | Info `#7FB7E8` | Filled badge with paperclip icon |
| Confirmed | A human signed off | Primary `#72D6B0` | Solid badge with check icon, brief settle animation on the moment it changes |
| Disputed | Someone challenged the entry | Danger `#E47D7D` | Solid badge with warning icon, single gentle shake on change |

- Badges are always icon + short text label (≤ 20 characters), never color alone.
- A record never jumps straight to "Confirmed" styling without the person seeing the
  review screen first — the animation is the reward for that action, not a shortcut
  past it.
- Every AI-filled field stays editable until a person confirms it.

## Accessibility and interaction

- Keyboard navigation and visible focus.
- Labels associated with form controls.
- Accessible names for icon-only controls.
- Adequate contrast (verify all accent-on-background pairs above meet WCAG AA, 4.5:1
  for body text).
- Clear error messages.
- Recording state must not rely on sound alone.
- No clipped multilingual text.
- Full `prefers-reduced-motion` support, as described in **Motion and effects**.

## Interface language

Prefer simple labels:
- "Record site update"
- "Review transcript"
- "Needs confirmation"
- "Evidence attached"
- "Disputed"
- "Not found in site records"

## Trust rules

A reported update is not automatically verified. An attached document does not
automatically prove every field in an event. "Confirmed" means an authorized person
confirmed the entry; it does not mean the system independently verified physical work.
Every AI-generated field must be editable before confirmation.

## Open decisions still worth settling

- **Language support for auth screens**: this draft assumes English-only for the MVP,
  with the Malayalam/Hindi font support above kept ready for the timeline and other
  content screens. Confirm, or add bilingual labels to auth now.
- **Branding**: no logo exists yet — the auth screen above uses a typographic
  wordmark. Swap in a logo when one exists; don't design around a placeholder beyond
  that.
- **ElevenLabs UI vs. hand-rolled waveform**: worth a quick spike with Claude Code to
  see which is faster to wire into the existing Gemini upload flow before committing.

## Working with Claude Code

1. Add this file, `README.md`, and a short `CLAUDE.md` to the repo root. `CLAUDE.md`
   should tell Claude Code to read `design.md` before touching any UI, and to prefer
   shadcn/ui primitives + Motion over hand-written CSS animation.
2. Build one screen at a time, in this order: auth → sign-up wizard → shared shell and
   bottom nav → Capture (voice) flow → Review/confirmation → Timeline → Ask → Evidence.
3. After each screen, check it on a real Android phone with "Remove animations" /
   reduced-motion turned on in system settings, to confirm the fallback is clean.
4. Treat the evidence-status badges as a shared component built once and reused
   everywhere (timeline, review screen, evidence library) — never restyled per screen.

## Status

This file describes the intended UI direction, informed by current dark-mode
field-ops dashboard conventions, shadcn/Motion onboarding patterns, and status-badge
research. Update it as screens are built and real user feedback comes in.