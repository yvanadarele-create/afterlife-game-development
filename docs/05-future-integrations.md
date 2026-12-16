# Future integrations and when each is needed

Nothing here is connected yet unless the audit says so. **(cost)** marks paid services that need your approval first.

| When | Integration | Purpose | Interface it plugs into |
|---|---|---|---|
| Now | GitHub repository (private) | Backup, CI, history | — |
| Phase 1 | PostHog or similar (cost at scale) | Consent-gated playtest analytics | `services.analytics` |
| Phase 1 | Sentry project for AFTERLIFE | Prototype error reports | `services.errors` |
| Phase 1 | Linear project "AFTERLIFE" | Backlog and milestones | — |
| Phase 2 | Unreal Engine 5 workstation **(cost: hardware)** | Production client | reads `content/` |
| Phase 2 | Git LFS or Perforce **(cost)** | Large binary assets | — |
| Phase 2 | Unreal agent tooling (already installed as a plugin) | Let Claude drive the editor on your machine | — |
| Phase 2 | Meshy API **(cost)** | Concept and prop models; not hero characters | asset pipeline |
| Phase 2–3 | FMOD or Wwise (licence depends on budget) | Adaptive music | client audio layer |
| Phase 2–3 | Freelancers via Fiverr or direct **(cost)** | Character art, animation, music | — |
| Phase 4 | Steamworks **(cost: app fee)** | Store page, ownership, achievements, cloud saves | `services.identity`, `services.saves`, `services.commerce` |
| Phase 4 | Backend (e.g. on Railway) **(cost)** | Accounts, entitlement ledger, receipt verification | `services.identity`, `services.commerce` |
| Phase 4 | Brevo or MailerLite | Wishlist and newsletter campaigns | — |
| Phase 4 | Vercel | Official website and press kit | — |
| Phase 4 | Voice production **(cost)** | Voice acting | client |
| Phase 5 | Localisation vendor **(cost)** | Translations | text tables |
| Phase 6 | Epic Games Store, consoles **(cost, dev kits)** | More platforms | same interfaces, new adapters |
| Phase 6 | Subscription billing via platform stores | AFTERLIFE+ | `services.commerce` |
| Phase 7 | Moderation service, payouts and tax partner **(cost, legal)** | Creator marketplace | new `marketplace` service |
| Multiplayer phase | Online services (e.g. Epic Online Services or a dedicated backend) | Co-op and shared spaces | new `online` service |
