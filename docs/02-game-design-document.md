# AFTERLIFE: Game Design Document

Version 0.1, December 2026. Living document. Sections marked **Built** exist in the v0.1 prototype; everything else is design.

## 1. Vision

**AFTERLIFE — The World Is Yours.**
A third-person fantasy life-simulation RPG about becoming someone. You arrive in the universe of Aurelia with almost nothing and build a life: education, work, business, friendships, rivalries, love, fashion, exploration and the mystery of a broken cosmic force called the Weave.

> "You do not choose the world you enter. But you can choose the person you become."

**Pillars**
1. **Many definitions of success.** Wealth, knowledge, community, art, adventure and peace are all valid endings.
2. **People remember.** Every important character has goals and secrets, and remembers what you did.
3. **Failure is a chapter, not an ending.** Debt, eviction, a failed exam or a collapse all cost something, and all can be recovered from.
4. **A world worth escaping into.** Ethereal futuristic fantasy: luminous, stylized and cinematic, never photoreal.
5. **Respect for the player.** No pay-to-win, no loot boxes, no streaks that punish breaks.

**Audience:** primarily ages 16–25; designed to be welcoming more widely. Rating target: Teen / PEGI 12.
**Platforms:** PC (Steam) first; consoles after launch. The web prototype is a design tool, not the product.

## 2. Core loop

**Discover → Choose → Experience → Progress → Unlock new possibilities**

| Horizon | Example goals |
|---|---|
| Minutes | Serve a shift, win an argument, buy a meal, find a hidden view |
| Hours | Pass an exam, earn a promotion, resolve a side story, befriend a rival |
| Weeks | Open a business, master a career path, unlock a region, finish a life chapter |

## 3. The player's life

**Life chapters** are narrative milestones, not levels: The Beginning (Built) → The Struggle (Built) → The Awakening (Built, entry) → The Rise → The Conflict → The Freedom → Beyond.

**Needs:** energy and hunger (Built). Running out leads to a collapse with a recoverable fee. Planned additions: comfort and social battery, kept light so they never become chores.

**Time:** 2 game minutes per real second, a full day and night cycle, opening hours and NPC schedules (Built).

## 4. Character creation and fashion

**Built:** origin (Human, Aetherian), 4 body types, skin tones, eyes, 6 hairstyles, hair colour, makeup, accessories, voice, movement style; changing appearance later.
**Planned:** face sculpting sliders, more origins (Celestial, Draconic, Forest Spirit), layered clothing, saved outfit presets, photo mode.

**Fashion:** 10 categories (Built, one outfit each). Clothes are cosmetic only and earned with Aur in play. Paid collections (later) follow the same rule: they never change stats.

## 5. Skills and paths

Seven skills: Intelligence, Creativity, Physical, Social, Business, Survival, Magic. Each grows through what you do (Built). Level = ⌊√(xp/12)⌋.

**Paths** open when skills combine. Designer (Creativity 3 + Business 2) is Built. Inventor, Community leader, Explorer and Weaver are planned. A path unlocks new activities and characters, never just a number.

## 6. Careers, education and business

- **Built:** Café Aurora job with an order-taking mini-game and three ranks; Lumen Academy enrolment, four lessons and an exam with retakes; paid design commissions.
- **Planned careers:** engineering, architecture, healing, research, teaching, diplomacy, art and design, entertainment, sport, exploration, craft, technology, public leadership. Each has entry requirements, a ranked ladder and signature activities.
- **Entrepreneurship (planned, Phase 3):** find a market gap → research demand → source materials → make the product or service → open (rent a unit) → find customers → run daily operations → hire NPCs → compete with rivals → expand or restructure. Business types: restaurant, fashion label, tech studio, construction, retail, tourism, workshop, entertainment.

## 7. Economy

- **Aur** is the only in-world currency. It is earned in play and is **never sold for real money**.
- Income: wages, tips, commissions, side stories; later businesses and trade.
- Costs: rent (20/night), food (price depends on your choices), education, clothing; later transport, repairs, taxes and business upkeep.
- Setbacks: debt, eviction at 60 Aur owed, collapse fee. All recoverable.
- Prices respond to the story: the Bread and Prices outcome sets the city's food price (Built).

## 8. Relationships

Values from −100 to +100, shown as tiers from Enemy to Close friend. NPCs keep memories of key events (Built). Secrets reveal at +50 (Built). Rival-to-ally arc: Lio (Built).
**Planned:** friendship decay without contact (gentle), romance (optional, adults only, consent-based, never required), family, mentorship, business partners, betrayal and reconciliation arcs.

## 9. Characters (current cast)

| Character | Role | Arc |
|---|---|---|
| Seren Ashveil (Aetherian) | Mentor, scholar | Teaches the Weave; hides why she left the Assembly |
| Kai Moreno | Café owner | First employer; the café is close to failing |
| Lio Vance | Rival student | Proud and afraid of failing; can become an ally |
| Mira Okoye | Community organizer | Moral centre of the Lower Wards |
| Vasko Drel | Merchant | Opportunist squeezed by a hidden levy |
| Nova Sinclair | Fashion designer | Gatekeeper of the Designer path |

## 10. World: Aurelia

| Region | Identity | Play focus | Status |
|---|---|---|---|
| The Crown | Gold, violet, sapphire glass city | Education, careers, fashion, politics | Prototype (one district) |
| The Verdant Lands | Emerald forests, floating islands | Farming, building, crafting, community | Next |
| The Azure Coast | Turquoise sea, resorts, ports | Trade, tourism, festivals, water sports | Planned |
| The Ashen Frontier | Crimson and charcoal, castles, dragons | Combat, expeditions, treasure | Planned |
| The Celestial Reach | Lavender and starlight | Magic, research, high-level mysteries | Planned |

World structure: shared public spaces, personal spaces (home, business interiors) and instanced experiences (missions, dungeons, story chapters).

## 11. Story

**Central myth:** the Weave once connected every choice, bond and possible future. It fractured. Five factions compete over what comes next: the Crown Assembly, the Meridian Guild, the Astral Academy, the Freebound and the Veiled. The player is **Unwritten**: someone with no thread in the old ledgers.

Three narrative layers: personal stories, regional stories, the central mystery. Multiple endings depend on alliances, reputation and achievements.

**Built example:** "Bread and Prices" has five outcomes (pay, expose, negotiate, exploit, walk away) that change reputation, relationships, food prices and a future story flag.

## 12. Conflict and combat (planned, Phase 3+)

Problems can be solved by intelligence, negotiation, preparation, alliances, strategy, courage or combat. Combat is optional for most of the game and central only in the Ashen Frontier: responsive third-person action with dodge, block, abilities and boss encounters, plus an accessibility mode.

## 13. Art direction

**Ethereal futuristic fantasy.** Stylized, luminous characters; smooth skin shading; expressive faces; elegant silhouettes; cinematic grading; soft bloom; a distinct palette per region. Never photoreal, never childish. The prototype's procedural characters are placeholders; production characters need professional character art (see the roadmap).

## 14. Audio

Each region has its own musical identity (see `content/regions.json`). Music is adaptive: it shifts with day and night, region and dramatic moments. **Built:** a procedural day/night ambient score. **Planned:** a composer, audio middleware and voice acting.

## 15. Engagement ethics

Built on autonomy, competence, relatedness, curiosity, identity, ownership, progression and belonging. **Banned:** loot boxes, paid randomness, fake scarcity timers, compulsory daily streaks, selling Aur, pay-to-win.

## 16. Monetization (design only, nothing is built)

| Product | Rule |
|---|---|
| Base game | One-time purchase |
| Cosmetic fashion collections | Cosmetic only; also many earnable cosmetics in play |
| Expansions / DLC | New regions and stories; the base story is complete without them |
| AFTERLIFE+ (optional subscription) | Extras such as monthly style drops and more cloud save slots. Never power or progress. Lapsing never deletes owned or created content |
| Creator marketplace (far future) | Moderated, revenue-shared, after legal and safety work |

## 17. Safety and privacy

Age-appropriate content; romance only between adult characters, always optional. For future multiplayer: chat filtering, reporting and blocking, private-by-default profiles. Analytics only with consent and no personal data in events.

## 18. Open questions

1. Engine decision (ADR 0001).
2. Does multiplayer belong in 1.0, or after launch? Recommendation: after launch.
3. Single persistent life, or a new life per save slot? Recommendation: save slots.
4. Pricing and platform order: decided by the owner later.
