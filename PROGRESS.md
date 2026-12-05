# In a Minute — progress (v0.2 private beta)
Static, offline-capable PWA. No backend, accounts, analytics, network calls or paid services. Billing is NOT active.

## Completed
- Renamed/redesigned from "Gimme a Minute": palette #FFF5E5/#F4B84D/#E47D69/#8E9CD8/#3D7765, Fredoka + DM Sans (bundled OFL fonts, no CDN), original SVG logo/icons, reduced-motion support.
- Rules extracted to pure functions (`src/core.js`); original 12 activity sets preserved in `src/content.js`.
- Reset flow: parent previews/toggles options → PIN-aware approval → wheel / mystery cards / direct list → mission → reflection → repair offers → caregiver confirmation → fresh start. Override/cancel records nothing.
- Safeguards: no random choice for ages 2–3 discipline; safety incidents never use games (adult-led list only after "everyone is safe"); hurt/safety require safety confirmation; "check for a need first" path records nothing; apologies never forced ("not ready yet" valid); custom activities screened for punitive/physical/isolating/depriving text (fails closed).
- Calm corner: optional 1-minute timer, bubble/square breathing, 5-4-3-2-1, squeeze-and-melt, comfort corner (age-grouped), feelings check-in (feeling name only).
- Together: household rules, daily responsibilities checklist (no points), family meeting planner (premium), per-child progress counts (no scores/leaderboards).
- Family profiles (nickname + age band only), per-profile options/custom activities/history; onboarding (5 steps); local PIN (hashed, convenience only); export (PIN hash excluded), clear history, delete all.
- Free vs premium boundaries (`PLAN` in content.js; local preview toggle only): free 2 profiles/3 custom activities/no meeting planner; premium 8/50/planner.
- PWA: manifest, icons (PNG + maskable + SVG), service worker (cache name `iam-v1`; bump on release), offline verified.
- Versioned data schema + defensive migration; storage-blocked fallback with warning.

## Test results (actual, run in this container, Chromium via Playwright)
- `node --test tests/*.test.js`: **30 pass, 0 fail** (13 unit tests of core rules, 17 browser tests).
- Covered: all 6 ages × 11 categories have options; wheel pointer alignment for n=1..12 and every index; DOM spin lands expected segment; toddler/safety no-games; option toggles persist; override; custom screening and free limits; PIN gate (wrong/right PIN, hash not plaintext); note only saved if opted in; export/delete; calm tools; no overflow/unlabelled controls/targets <40px at 320/390/1024 widths on all tabs; reduced motion; manifest, SW and offline reload; blocked storage; no console errors.
- Run: `npm i -D playwright` (or global), then `npm test`; serve with `npm start`.

## Not verified / limitations
- Not tested on real iOS Safari or Android devices (only desktop Chromium emulation). Install prompts untested on device.
- No automated contrast checker or screen-reader run; accessibility is checked structurally only. Manual VoiceOver/TalkBack pass needed.
- Activity text is draft; **not reviewed by a child-development professional** (required before any commercial release). Age adaptations are templates.
- PIN is local convenience, not authentication. Data is per-browser; clearing site data deletes it; no cross-device sync.
- Old v0 localStorage keys (`gimme-v1-*`) are not migrated (prototype was never deployed).

## Remaining / next
1. Real-device testing (iOS/Android), screen-reader pass.
2. Professional review of activity content; expand to ~20 behavior groups only with reviewed content.
3. Owner decision: hosting target for a private beta link (static host; no deployment done), COPPA/legal review before any backend.
4. Backend, auth, billing only after review/approval (STATUS.md milestone 5).

## Blockers
None for the static beta. Public release and any paid service await owner approval.
