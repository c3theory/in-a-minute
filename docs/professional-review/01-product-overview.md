# 1. Product overview

**Gimme a Minute** is a playful, age-adaptive family tool that helps children pause, regulate, reflect, repair and try again, with a grown-up present. It is a static offline-first web app (PWA) with optional parent accounts.

## Users
- **Parents / guardians (adults):** configure profiles, approve options, set a PIN, manage data, optionally create an account.
- **Children (ages 2–17, six bands):** use the app only with an adult present. They never create accounts, enter email addresses or contact anyone.

## Core experiences
| Area | What it does |
|---|---|
| Reset ("Make it right") | Adult picks what happened; checks for unmet needs first; previews and approves the options; the child spins a wheel, picks a mystery card or chooses from a list; completes a short repair/practice action; reflects; optionally offers a repair; fresh start. |
| Celebrate | Same flow for positive choices; the child picks a celebration. |
| Calm | Breathing cloud, sun timer, calming activities, a feelings check-in. Never framed as punishment. |
| Together | Family rules, responsibilities, family meeting agenda. |
| For me (parent corner) | Parent-only reset corner, routine/meal/task planning, resource finder (typed ZIP, no location access), childcare directory links (external, unverified), saved resources. |
| Grown-ups | Profiles, custom activities (screened), plans, privacy, backup/restore, account, display settings. |

## Design principles (as implemented)
No physical punishment, isolation, shame, deprivation of essentials or forced exercise; needs and safety come before consequences; feelings are never punished; apologies are invitations; toddlers (2–3) get adult-led redirection only with no random choice; teen mode emphasises autonomy and proportionality.

## What it is not
Not therapy, diagnosis, medical or crisis advice; not for unsupervised use; not a surveillance or reward-tracking tool; does not promise behavioural outcomes.

## Data summary
Nickname + age band, completed activities, feelings, optional notes — stored on the device. Optional opt-in cloud sync (never notes, never the parent corner). No ads, analytics or tracking. See doc 8.

## Current maturity
Private beta. All content is `draft-unreviewed`. Public release is gated (`Core.releaseGate`): until review is recorded, public builds hide "Make it right", custom activities and the parent corner.
