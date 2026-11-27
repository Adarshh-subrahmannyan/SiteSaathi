# CLAUDE.md

Before modifying any UI, components, or styles in SiteSaathi, read [documents/design.md](documents/design.md).

## UI Conventions
- Prefer editable `shadcn/ui`-style primitives in `src/components/ui/` (`Button`, `Input`, `Textarea`, `Label`, `Card`, `Select`, `Badge`, `ModalDialog`) over ad-hoc element styling.
- Use `motion/react` (`MotionProvider` with `reducedMotion="user"`) for purposeful state transitions (`recording`, `processing`, `confirmed`, `disputed`, step transitions, and height-animated inline errors) rather than hand-written decorative CSS animations.
- Always reuse `StatusBadge` from `src/components/status-badge.tsx` for event trust statuses (`reported`, `documented`, `confirmed`, `disputed`) — never define per-screen status badges.
- Keep reported information visually and textually distinct from confirmed records. Never label AI output as confirmed without explicit human review.
- Verify `npm run typecheck`, `npm run lint`, and `npm run build` after UI changes.
