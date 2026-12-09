# Processor agreements & sub-processors — checklist (owner/counsel)
| Provider | Role | Data | Agreement needed | Region setting | Status |
|---|---|---|---|---|---|
| Supabase | Database + auth | Parent email, snapshot | DPA | Choose region before real data | ☐ not done |
| Vercel | Hosting + serverless | Request logs, IPs | DPA | Function region | ☐ not done |
| Stripe | Payments | Parent billing data | Stripe DPA (standard) | — | ☐ not done |
| Email delivery (Supabase default or custom SMTP) | Auth emails | Parent email | DPA | — | ☐ not done |
Also: publish a sub-processor list; define backup retention; document international transfer mechanism; keep a record of processing activities; run a DPIA if required.
