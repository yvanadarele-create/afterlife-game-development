# Integration audit

Checked on 16 December 2026, from the cloud development session. "Verified" means I called the service and it answered. Nothing below is assumed.

## Summary

| Status | Count | Meaning |
|---|---|---|
| Working | 9 | Connected and answered a live call, or used successfully in this project |
| Partial | 7 | Connected, but limited by plan, permissions, credits or missing setup |
| Not connected | 12+ | Needed later; no access today |

**The two blockers that matter most right now:**

1. **No Unreal Engine.** This container is Linux with 4 CPU cores, 15 GB of RAM and no GPU. Unreal Editor is not installed, and no computer of yours is attached. The Unreal plugin's skills need a running Unreal Editor, so they cannot do anything here. See [ADR 0001](adr/0001-engine-strategy.md).
2. **No remote backup yet.** The project is committed to git locally, but no AFTERLIFE repository exists on GitHub. Until one exists, the cloud container is the only copy, and the container is temporary.

## Working

| Integration | Verified how | What it is for |
|---|---|---|
| Cloud dev container | git 2.43, Node 22, Python 3.13, Docker, CMake/Clang, ffmpeg, headless Chromium with software WebGL | Building, testing and screenshotting the web prototype; running the rules engine tests |
| Claude artifacts | Published AFTERLIFE v0.1 | Sharing playable builds by link |
| Linear | Signed in as a workspace admin | Roadmap, backlog, bugs, milestones |
| Notion | Workspace reachable; no AFTERLIFE pages exist yet | Team wiki, a readable mirror of the design docs, meeting notes |
| Figma | Signed in | Reading designs; see Partial for editing |
| Sentry | Signed in; one existing organization | Crash and error reporting once the game has players |
| Fiverr | Search and vetting tools available | Finding freelance 3D artists, animators, composers and voice actors. Hiring and payment happen only on fiverr.com, by you |
| Gmail, Google Calendar, Google Drive | Connectors loaded (not exercised in this audit) | Communication, scheduling, storage for large source art |
| Vercel, Railway | Connectors loaded (not exercised) | Vercel: hosting web builds and the website. Railway: backend services later |

## Partial

| Integration | What works | What is missing | Needed for |
|---|---|---|---|
| GitHub | This session can push to repositories you attach | No AFTERLIFE repository. The `gh` command's token is invalid, and the GitHub plugin server is blocked by the network proxy | Version control backup, CI, code review |
| Unreal Engine plugin | Installed: `unreal-skill`, `unreal-mcp`, `create-toolset` | Needs a running Unreal Editor with its experimental agent toolset enabled, on a machine this session can reach | Driving the Unreal Editor from Claude |
| Figma | Read access | The current plan and seat may not allow editing team files | HUD, menu and character-creator design; style guide |
| Sentry | Account works | No AFTERLIFE project or DSN. Creating one is your call | Production crash reports |
| Picsart | Connected | Limited credits on the current plan | Trailers, store-page videos, social clips |
| Meshy 3D (plugin) | Skills installed | No Meshy API key configured. Paid service | Fast first-pass 3D props and concept models (not final hero characters) |
| Brevo, MailerLite | Connectors loaded | No AFTERLIFE list or sender set up | Newsletter and wishlist campaigns before launch |

## Failed to connect (network proxy refused)

PostHog, Amplitude, the GitHub plugin server, and the plugin copies of Figma and Linear (the direct Figma and Linear connectors above do work). Datadog and BigQuery need sign-in. **None of these are needed for the current phase.** Analytics should wait until there are playtesters, and only with player consent.

## Not connected, needed later

| Integration | Needed at | Why |
|---|---|---|
| Unreal Engine 5 workstation (Windows, modern NVIDIA/AMD GPU, 32 GB+ RAM) | Phase 2 | Production client |
| Git LFS or Perforce | Phase 2 | Large binary art in the Unreal project |
| Steamworks (app ID, partner account) | Phase 4 | Wishlists, store page, ownership, achievements, cloud saves |
| Backend: accounts, cloud saves, entitlements | Phase 4 | Cross-device saves; verified ownership |
| Payment provider for any web store | Phase 5, only if selling outside platform stores | Platform stores handle payment themselves |
| Epic Games Store, console SDKs | After PC launch | Additional platforms |
| Audio middleware (FMOD or Wwise) | Phase 2–3 | Adaptive regional music |
| Voice production | Phase 4 | Voice acting |
| Content moderation service | Before any creator marketplace | Safety for user-generated content |

## What I need from you

1. **Engine decision:** approve the recommendation in ADR 0001, or choose otherwise.
2. **GitHub:** create an empty **private** repository named `AFTERLIFE` (the other repositories in your account are public, which is not right for a commercial game), or tell me to push to an existing one.
3. Later, not now: a Sentry project, a Steamworks account and an Unreal workstation. Each of these is a decision for you.
