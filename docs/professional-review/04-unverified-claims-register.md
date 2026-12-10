# 4. Unverified claims register

Every statement below is **unverified** unless a reviewer marks it otherwise in doc 11. "Where" says where the claim appears or is implied so it can be removed or softened.

| ID | Claim (explicit or implied) | Where | Status | Action needed |
|---|---|---|---|---|
| C1 | Activities are developmentally appropriate for each age band | Onboarding, About, activity text | Unverified | Professional developmental review (docs 6, 7) |
| C2 | Activities are non-humiliating and non-corporal | Onboarding, About | Partly checked mechanically (custom-text filter + tests); wording unreviewed | Professional language review |
| C3 | Playful wheel/mystery cards improve cooperation | Design rationale only (not stated to users) | Unverified; **do not market** | Remove from any marketing; pilot may measure |
| C4 | Needs-first routing reduces unfair consequences | Product rationale | Unverified | Reviewer judgement |
| C5 | Reflection and repair steps build skills / empathy | Product rationale | Unverified; **no outcome claims allowed** | Reviewer judgement; pilot |
| C6 | Breathing/calm tools help regulation | Calm tab wording is "optional" and non-promissory | Unverified | Reviewer to check instructions are safe (e.g. breath holds for children) |
| C7 | Toddler path (2–3) is adult-led and safe | Design | Unverified | Reviewer judgement |
| C8 | Teen wording respects autonomy and proportionality | Design | Unverified | Adolescent specialist review |
| C9 | Safety incidents are handled appropriately (no games, adult first) | Design; tested that games are bypassed | Behaviour verified by tests; adequacy unverified | Reviewer to judge adequacy and add escalation text |
| C10 | "No ads, analytics or tracking" | Privacy notice, UI | Verified in code/tests for this build (no third-party scripts; CSP) — must be re-verified each release | Re-run tests; counsel to confirm wording |
| C11 | Data minimisation: nickname + age band only | Privacy notice | Verified in code; legal sufficiency unverified | Counsel |
| C12 | Parent corner data never leaves the device | Privacy notice | Verified by tests for sync payload; legal wording unverified | Counsel |
| C13 | Resource directory entries are real organisations | Parent corner | **Unverified**: root URLs not link-checked; no provider credentials claimed | Owner/reviewer to verify each entry before release |
| C14 | Third-party childcare sites are reputable | Not claimed | Not claimed; they are labelled external and unverified | Keep disclaimer |
| C15 | Accessibility (WCAG 2.2 AA) | Not claimed publicly | Automated axe checks pass; **no manual/assistive-technology audit** | Manual audit before claiming |
| C16 | Works offline | Marketing/help | Verified by automated tests (Chromium) on this build; other browsers/devices untested | Cross-browser test |
| C17 | Compliance with COPPA/GDPR/state law | Not claimed | **Not claimed.** Legal review not done | Counsel (docs 8, legal/) |
| C18 | Crisis/safety contact numbers are correct for the user's region | help.html (US examples) | Unverified by team | Reviewer to confirm per launch region |

**Rule:** no marketing, store listing or UI text may assert C1–C9 or C13–C17 as fact until the register row is changed to *Verified* in doc 11 with a named verifier.
