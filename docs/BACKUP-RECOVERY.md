# Backup and recovery

## Parent-facing
| Need | How |
|---|---|
| Back up on this device | Grown-ups → **Export my data (JSON)**. Store the file safely; it contains child nicknames and notes. The PIN hash is never exported. |
| Restore | Grown-ups → **Restore from a backup file** → confirm (PIN if set). Replaces profiles/history on this device; your PIN, plan and sign-in are kept. Invalid, newer-version or oversized files are rejected without changing anything. |
| New device | Export + restore, or sign in and enable sync on both devices (notes and parent corner never sync). |
| App error / blank screen | Recovery screen offers Reload, **Download a backup**, and Erase (last resort). |
| Lost PIN | Export is blocked without the PIN only in the UI; use browser data tools or reset via "Erase local data" after exporting from the recovery screen. |

## Operator-facing (cloud)
- **Supabase:** enable automated backups / point-in-time recovery on the plan chosen (**plan feature and cost to be confirmed by owner**). Test a restore into a scratch project before launch.
- **Stripe:** subscription state is reconstructable from Stripe; the webhook re-syncs on events. A manual reconciliation script is **not built** (see DEPLOYMENT-REMAINING.md).
- **Secrets:** keep an offline, access-controlled record of which env vars exist (names only in docs); rotate on suspicion.
- **Account deletion vs backups:** deleted data may persist in provider backups until they expire; state the window in the privacy policy.
- **Recovery drills:** quarterly — restore a backup to staging, sign in, verify RLS and a sample snapshot.
