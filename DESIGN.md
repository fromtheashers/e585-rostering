# E585 Rostering interface

The roster is a stained-glass window: a member's jewel colour fills an assigned role; open panes invite someone to serve. This is a phone-first task interface for a small group, preserving the direction in PRODUCT.md and `.impeccable/surfaces/src-app.md`.

## Visual system

- Instrument Serif for greetings; Instrument Sans for controls and content. Both are self-hosted through the existing font packages.
- Colours, spacing, radii and type sizes live in `src/app/globals.css`. Light pages use white and stone panels; dark pages use charcoal surfaces. Follow the existing semantic tokens for text, muted content, positive/negative feedback and focus.
- Person colours come from `JEWELS` in `src/lib/palette.ts`. Colour is accompanied by visible names and role labels.
- A centred shell is at most 1040px wide. Home adds a Later Fridays sidebar from 960px; mobile has a fixed bottom tab bar, while desktop has inline navigation.
- Roster layouts respond to their own container, not the screen: two columns below 700px, one row above it. In the two-column layout an odd final pane spans both columns. Labels wrap and the You badge retains its shape.

## Interaction and accessibility

- Preserve native links, buttons, lists, labels and form controls. A roster is a labelled native list containing links or open-role actions.
- Touch targets are at least 44px, including the existing extended target areas for small controls.
- Every page has a focusable main target for Skip to content. Fragment scrolling leaves room for the sticky header.
- Destructive confirmations are inline, focus Cancel when opened, support Escape and restore the initiating control on cancellation.
- Actions update optimistically and roll back on failure. Failed-save feedback remains until dismissed; ordinary confirmations may expire. Toasts must fit narrow phones.
- Unexpected page errors offer a retry and a path home. Error text explains a recovery step without exposing implementation details.
- Respect reduced motion, visible keyboard focus and both system colour themes. Use long sample names and labels when checking layout changes.

## Motion

- Motion helpers live in `src/components/motion.tsx`; their styles are under "Motion details" in `globals.css`. Everything uses transform, opacity or a one-off `clip-path`, and reduced motion turns it off.
- A pane that fills while the window is on screen spreads its jewel colour from the tap (460ms). Panes already filled when a page opens just appear. Filling the last required role adds a short burst of white shards (360ms), the app's only celebration.
- Yes / Maybe / No controls have one gliding pill (240ms). Inline confirmations grow from the tapped button (150ms). PIN rules tick off while typing.
- The loading screen is shaped like the home page, roster window included, with a soft sweep.
- Disclosures (Edit, More options) ease their contents in under the summary (180ms) and fade out quicker (120ms). Sections open when a page loads just show.
- A form's answer (saved, or what went wrong) eases in where it appears (180ms), and arrives again on every submit, even when it's the same error. A copy that worked springs its tick in (220ms).
- Counts beside things you tap (the home heading, a month's meeting count) follow the instant update, not the server. Small counts you change (meetings in a month, people on the list) push up or down (220ms, `PushNumber`); counts that only change between pages just appear.

## Current verification

See `docs/ui-ux-audit-2026-11-12.md` for findings, implemented improvements, checks and limits. Existing raster icons are retained; no new images were produced for this pass.
