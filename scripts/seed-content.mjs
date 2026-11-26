// Starter content applied on top of the CSV by seed-from-csv.mjs.
// Everything written here comes from general EVE knowledge, not from the original chats,
// so entries that get a body are marked "to-verify" unless a status is given explicitly.

/** [keepId, dropId]: the dropped entry's links are added to the kept one. */
export const merges = [
  ['tengu-cloaky-probe-hunter-fit', 'tengu-cloaky-hunter-fit'],
  ['polycrase-x-grade-market-research', 'polycrase-x-grade-research'],
  ['prospect-for-gneiss-harvesting', 'prospect-gneiss-fit'],
  ['bifrost-fit-assessment', 'bifrost-frosty-fit'],
  ['hulk-moon-mining-setup', 'hulk-moon-fit'],
  ['gas-huffing-ships', 'gas-huffers'],
  ['best-ore-to-mine', 'best-asteroid-to-mine'],
  ['onnamon-trading-opportunity', 'jita-to-onnamon-trade'],
];

const docNote = (what) =>
  `The full ${what} is in the project doc linked under Sources. Copy the important parts in here so they're searchable.`;

/** Per-entry overrides: title, summary, tags, body, status. */
export const content = {
  // ---------------- Combat sites ----------------
  'guristas-watch-site-npc-site-reference-list': {
    tags: ['guristas', 'signatures', 'drake', 'battlecruiser', 'reference'],
    body: `## Key points
- Guristas Watch is a combat signature with a **ship-size restriction** (T2 battlecruiser maximum, per the chat).
- A **Drake** was the suggestion: big passive shield tank and kinetic missiles, which suit Guristas.
- Guristas NPCs mostly deal **kinetic and thermal** damage and are weakest to kinetic and thermal.

## Where to look up any NPC site
- **EVE University wiki**: site walkthroughs, spawns and triggers
- **Anoik.is**: wormhole sites and Sleeper spawns
- **EVE Ref**: item and NPC data straight from the game files`,
    links: [
      { label: 'EVE University wiki', url: 'https://wiki.eveuniversity.org/' },
      { label: 'Anoik.is', url: 'https://anoik.is/' },
      { label: 'EVE Ref', url: 'https://everef.net/' },
    ],
  },
  'abyssal-artifact-recovery-homefront-site': {
    tags: ['homefront', 'group content', 'mining', 'abyssal'],
    body: `## Key points
- A Homefront operations site built for **5 pilots** that mixes mining with combat.
- Payouts, allowed ships and the way out when stuck solo are covered in the linked chat.
- Check the site's ship restrictions before warping in.`,
  },
  'pith-npc-damage-types': {
    summary: 'Guristas NPCs: what they deal and what to shoot them with',
    tags: ['guristas', 'damage types', 'tank', 'pith'],
    body: `## Key points
- "Pith" is the Guristas-branded line of shield modules (Pith shield boosters, hardeners, etc.).
- **Guristas NPCs deal** mostly kinetic, then thermal. Tank **kinetic** first, thermal second.
- **Shoot them with** kinetic (best) or thermal. Caldari missiles and hybrids fit naturally.

| Faction | Deals | Weak to |
|---|---|---|
| Guristas | Kinetic / Thermal | Kinetic / Thermal |`,
  },
  'running-sites-from-screenshot-paladin': {
    tags: ['paladin', 'marauder', 'guristas', 'drones', 'venture', 'gas'],
    body: `## Key points
- Fit review of a battleship for **Guristas and Rogue Drone** sites.
- Covers the **Lancer** implant question.
- Also has a **Venture gas fit**, with and without a microwarpdrive.`,
  },

  // ---------------- Exploration & travel ----------------
  'needlejack-filaments-wormhole-ore-sites': {
    tags: ['filaments', 'needlejack', 'wormholes', 'ore sites', 'null-sec'],
    body: `## Needlejack filaments
- One-way trips into null-sec for you and nearby fleet members (the pilot count depends on the filament).
- **Noise** and **Signal** variants pick destinations differently. The details are in the linked chat.
- You can't choose the exact system, so bring probes or a way home.

## Wormhole ore sites (rough ranking)
- **Core** deposits usually hold the most valuable ores. **Isolated Core** came out on top in the chat.
- **Frontier** deposits are middling, and **Perimeter** deposits have the cheapest ores.`,
  },
  'wormhole-type-question': {
    summary: 'How to read wormhole types and what they lead to',
    tags: ['wormholes', 'k162', 'statics', 'anoik'],
    body: `## Key points
- Each wormhole has a **type code** (e.g. "B274"). The code says which class of space it leads to, its lifetime and mass limits.
- **K162** is always the *exit* side of a hole opened from elsewhere. Show Info only tells you the rough destination.
- Each wormhole system has fixed **statics**: holes that always respawn to the same class.
- Look up any code or system on **Anoik.is**.`,
    links: [{ label: 'Anoik.is', url: 'https://anoik.is/' }],
  },

  // ---------------- PvP & mechanics ----------------
  'initiator-structures-bastion-gate-timer-drones-vs-warp-bubble': {
    tags: ['marauder', 'bastion', 'timers', 'warp bubble', 'drones', 'structures'],
    body: `## Key points
- **Initiators** (Unknown Comms / Logistics / Engineering) are the structures discussed in the chat.
- **Bastion**: while it's active, a Marauder can't move, warp or jump, and can't receive remote repairs. Turn it off and let the cycle end before you try to leave.
- **Weapons timer**: after you shoot, a short timer stops you jumping through gates and docking.
- **Mobile warp disruptors (bubbles)** can be shot. Drones that do high damage kill them fastest. The chat compares which drones are best.`,
  },

  // ---------------- Market & trading ----------------
  'stereo-collapse-signal-disposal': {
    tags: ['minmatar', 'military campaigns', 'loot', 'selling'],
    body: `## Key points
- Choice: **sell** it on the market, or **turn it in** for the Minmatar campaign at the Amo item trader.
- The campaign is found in the **Military Campaigns** window (see the chat for where that is).
- Compare the market price to the campaign reward before deciding.`,
  },
  'onnamon-trading-opportunity': {
    title: 'Onnamon trading (Jita → Onnamon)',
    summary: 'Hauling goods from Jita to Onnamon for profit',
    tags: ['trading', 'hauling', 'onnamon', 'jita'],
    body: `## Key points
- Trade idea: buy in **Jita**, haul to **Onnamon**, sell for a markup.
- Check that the route is high-sec, the item volume against your hauler's cargo, and how fast it sells in Onnamon.
- Include broker fees and sales tax (they depend on your skills and standings) in the margin.
- The actual numbers are in the trade doc and the trade run ledger.`,
  },
  'trade-run-1-ledger': {
    tags: ['trading', 'ledger', 'onnamon'],
    status: 'stub',
    body: docNote('ledger'),
  },

  // ---------------- Ship fits ----------------
  'tengu-cloaky-probe-hunter-fit': {
    summary: 'Covert subsystem Tengu with Expanded Probe Launcher; skill gap ~5–7 weeks; fit review from screenshot',
    tags: ['tengu', 't3 cruiser', 'covert ops', 'probing', 'hunter'],
    body: `## Key points
- Uses the **Covert Reconfiguration** defensive subsystem so the Tengu can fit a covert ops cloak and warp cloaked.
- **Expanded Probe Launcher** fires combat probes as well as core probes, so it can hunt ships as well as sites.
- The skill gap was about **5–7 weeks** at the time of the chat.
- Fit text: paste it below in a code block so the Copy button works.`,
  },
  'noctis-salvager-fit': {
    tags: ['noctis', 'salvage', 'tractor beam', 'ore'],
    body: `## Key points
- ORE salvage ship with bonuses to **salvagers** and **tractor beams**.
- The fit was converted to EVE's import format, which goes in a code block so you can copy it.
- **An empty low slot was flagged.** Fill it, for example with a cargo or warp-speed module.`,
  },
  'smartbomb-shuttle-ship': {
    tags: ['smartbomb'],
    status: 'stub',
    body: '',
  },
  'prospect-for-gneiss-harvesting': {
    summary: 'Prospect fit for mining Gneiss, with a covert ops cloak',
    tags: ['prospect', 'expedition frigate', 'gneiss', 'covert ops', 'mining'],
    body: `## Key points
- The **Prospect** is ORE's expedition frigate. It can fit a covert ops cloak, so it can move around null-sec or wormholes unseen.
- Its ore hold also takes gas, so the same hull works for gas huffing.
- **Gneiss** is a low- and null-sec ore. Check the current price against other ore before committing.
- The full fit is in the project doc linked under Sources.`,
  },
  'bifrost-fit-assessment': {
    summary: 'Minmatar command destroyer fit review',
    tags: ['bifrost', 'command destroyer', 'minmatar', 'boosts'],
    body: `## Key points
- The **Bifrost** is the Minmatar command destroyer. It can fit **command bursts** and a **Micro Jump Field Generator** that throws nearby ships 100 km.
- The fit review and the "frosty" version are in the chat and doc linked under Sources.`,
  },
  'hulk-moon-mining-setup': {
    summary: 'Hulk fit for moon ore with Modulated Strip Miner II and crystals',
    tags: ['hulk', 'exhumer', 'moon mining', 'crystals'],
    body: `## Key points
- The **Hulk** gives the highest mining yield but is fragile and has a small ore hold.
- Moon ore needs **Modulated Strip Miner II** (or the Deep Core version) to use **moon ore mining crystals**. T1 strip miners can't take crystals.
- Pair it with an Orca or a hauler for ore hold capacity.
- See also: *Crystals for Bitumens*.`,
  },
  'pacifier-scout-fit': {
    tags: ['pacifier', 'concord', 'scout', 'covert ops'],
    status: 'stub',
    body: docNote('fit'),
  },
  'mackinaw-verified-data': {
    tags: ['mackinaw', 'exhumer', 'ice', 'mining'],
    status: 'stub',
    body: docNote('verified stats'),
  },

  // ---------------- Ships & weapons ----------------
  'heavy-missile-ranges-thermoelectric-flux-log': {
    tags: ['heavy missiles', 'missiles', 'ammo', 'loot'],
    body: `## Key points
- **T2 heavy missiles**: **Fury** (more damage, worse application) and **Precision** (better against small, fast targets).
- **Faction heavy missiles** (e.g. Caldari Navy, Dread Guristas) have the same range as T1 and more damage.
- Range comes from missile velocity × flight time. Missile skills and rigs extend it.
- **Thermoelectric Flux Log**: the chat covers what it's worth. Check the current market price.`,
  },
  'breacher-pod-launcher': {
    tags: ['deathless', 'breacher pods', 'zarzakh', 'damage over time'],
    body: `## Key points
- The Deathless weapon system: **Breacher Pods** do damage over time based on a percentage of the target's hull.
- Skills and the Deathless ships are tied to **Zarzakh**.
- Blueprint materials are listed in the chat.`,
  },
  'marauders-list': {
    tags: ['marauder', 'golem', 'kronos', 'paladin', 'vargur', 'battleship'],
    body: `## Key points
| Marauder | Race | Weapons |
|---|---|---|
| Golem | Caldari | Missiles (cruise / torpedo) |
| Kronos | Gallente | Hybrid turrets |
| Paladin | Amarr | Lasers |
| Vargur | Minmatar | Projectiles |

- All can fit the **Bastion Module**: huge tank and extra range, but no moving while it's active.
- Training estimate from the chat: **about 3–6 months**, depending on your starting skills.`,
  },

  // ---------------- Mining ----------------
  'mercoxit-site-requirements-null-sec-income-options': {
    tags: ['mercoxit', 'deep core mining', 'null-sec', 'gas', 'prospect'],
    body: `## To mine Mercoxit
- **Deep Core Mining** skill
- A **Deep Core** mining module (Deep Core Strip Miner on barges and exhumers, or the Modulated Deep Core versions)
- **Mercoxit mining crystals** for better yield
- Deep Core Mining also lowers the chance of damaging gas clouds while mining Mercoxit.

## Alternatives
- Null-sec ore values are compared in the chat.
- Wormhole gas with a **Prospect** came up as an alternative income.`,
  },
  'brimful-sylvite-and-bitumens-value': {
    tags: ['moon ore', 'sylvite', 'bitumens', 'compression', 'ubiquitous'],
    body: `## Key points
- **Sylvite** and **Bitumens** are *Ubiquitous* (R4) moon ores. They're common and not worth much.
- **Brimful** variants yield about +15%. **Glistening** variants yield more.
- Compare them on **ISK per m³** against regular ores (e.g. Polycrase X-Grade).
- **Compress before selling or hauling.** Compressed ore is much smaller and often sells better.`,
  },
  'crystals-for-bitumens': {
    tags: ['moon ore', 'crystals', 'hulk', 'bitumens', 'ubiquitous'],
    body: `## Key points
- Use **Ubiquitous Moon Ore Mining Crystals** for Bitumens.
- You need **Modulated Strip Miner II** (or another crystal-capable module) on the Hulk. T1 strip miners can't load crystals.
- **Type A / B / C**: A gives the lowest yield but the least waste. B and C give more yield but waste more ore and wear out faster.
- Pick A for reliability and B or C for raw yield.`,
  },
  'best-ore-to-mine': {
    title: 'Best ore / asteroid to mine',
    summary: 'How to choose what to mine: ISK per m³, location and risk',
    tags: ['ore', 'isk per hour', 'arkonor', 'bistot', 'veldspar'],
    body: `## How to choose
- Compare on **ISK per m³ (compressed)** × your **m³ per hour**. Prices change, so use live Jita prices.
- **High-sec**: Veldspar, Scordite, Pyroxeres, Plagioclase are safe but low value.
- **Low- and null-sec**: Arkonor, Bistot, Crokite and Mercoxit are worth the most, but riskier.
- **Moon ore** and **wormhole ore sites** can beat both, depending on rarity.
- Variants such as *Concentrated*, *Dense* or *Stable* give a few percent more yield than the base ore.`,
  },
  'polycrase-x-grade-market-research': {
    title: 'Polycrase X-Grade market research',
    tags: ['polycrase', 'ore', 'market', 'prices'],
    body: `## Key points
- Market research on **Polycrase X-Grade**: price, volume and where it sells.
- Compare its ISK per m³ with moon ores such as Sylvite and Bitumens.
- The numbers are in the chat and project doc. Re-check prices before you act on them.`,
  },
  'orca-compression-for-ice': {
    summary: 'Compressing ice on the spot with an Orca',
    tags: ['orca', 'compression', 'ice', 'industrial core'],
    body: `## Key points
- The **Orca** can fit an **ice compressor** and compress ice in space, so it doesn't have to be hauled raw.
- Compression needs the **Industrial Core** to be active.
- Compressed ice is much smaller, which makes hauling and market logistics easier.`,
  },
  'small-hezorime-deposit-value': {
    summary: 'Value of a Small Hezorime Deposit',
    tags: ['hezorime', 'ore', 'null-sec'],
    body: `## Key points
- **Hezorime** is one of the newer null-sec ores.
- Value depends on its mineral mix and the current Jita price. Compare ISK per m³ before mining.
- "Small" deposits run out quickly, so they're good for a quick top-up rather than a long session.`,
  },
  'veldspar-comparison': {
    summary: 'Veldspar variants compared',
    tags: ['veldspar', 'high-sec', 'tritanium', 'ore'],
    body: `## Key points
- **Veldspar** refines into **Tritanium**. It's the most common high-sec ore.
- Variants (*Concentrated*, *Dense*, *Stable*) yield more per unit than plain Veldspar.
- Low ISK per m³, but plentiful and safe.`,
  },
  'eve-mining-guide': {
    summary: 'Overview of mining: ships, ores, skills and where to sell',
    tags: ['mining', 'guide', 'barges', 'exhumers', 'venture'],
    body: `## Ship ladder
- **Venture** (frigate) → **Procurer / Retriever / Covetor** (barges) → **Skiff / Mackinaw / Hulk** (exhumers)
- Roles: Procurer and Skiff for tank, Retriever and Mackinaw for ore hold, Covetor and Hulk for yield.
- **Orca** and **Porpoise** for boosts and compression.

## Core skills
- Mining, Astrogeology, Mining Barge, Exhumers, Mining Upgrades, Reprocessing (if you refine)

## Selling
- Compress, then sell in Jita, or reprocess and sell the minerals. Compare both.`,
  },
  'arkonor-mining-ship': {
    summary: 'Which ship to use for mining Arkonor',
    tags: ['arkonor', 'null-sec', 'exhumer', 'hulk', 'skiff'],
    body: `## Key points
- **Arkonor** is a high-value null-sec and wormhole ore.
- **Hulk** for maximum yield with protection around you, **Skiff** for solo or risky space, and **Mackinaw** for long AFK sessions.
- Watch local chat and d-scan, because Arkonor belts attract hunters.`,
  },
  't1-strip-miners-on-coherent-asteroids': {
    summary: 'Whether T1 strip miners work on these asteroids',
    tags: ['strip miner', 'crystals', 'barges'],
    body: `## Key points
- **T1 strip miners** mine any regular ore, but **can't use mining crystals**.
- To use crystals, train for **Modulated Strip Miner II** (or the Deep Core version).
- The chat covers the specifics for "coherent" asteroids.`,
  },

  // ---------------- Gas ----------------
  'wormhole-gas-site-value': {
    tags: ['gas', 'wormholes', 'sleepers', 'ninja huffing', 'caracal', 'gnosis'],
    body: `## Key points
- **Minor Perimeter Reservoir**: about **130M ISK** of gas at the time of the chat.
- **Ninja huffing**: harvest and leave before the Sleepers warp in.
- To clear the Sleepers instead, a **Caracal** or **Gnosis** was suggested.`,
  },
  'gas-sites-evaluation': {
    summary: 'Is this gas site worth huffing?',
    tags: ['gas', 'cosmic signatures', 'value'],
    body: `## How to judge a gas site
- What gas it holds (**Fullerites** in wormholes, **Mykoserocin** and **Cytoserocin** in k-space) and the current price per unit.
- Total units × price, against how long it takes with your harvesters.
- Risk: Sleepers or NPCs, and how visible the site is to other players.`,
  },
  'gas-hauling-vessels': {
    summary: 'Ships for moving harvested gas',
    tags: ['gas', 'hauling', 'miasmos', 'orca'],
    body: `## Key points
- Gas goes in **ore holds** or general cargo.
- Options: an ore-hold industrial such as the **Miasmos**, an **Orca** for big loads, or a **blockade runner** to get through dangerous space.
- Compressing gas reduces its volume.`,
  },
  'gas-huffing-ships': {
    summary: 'Ships for harvesting gas: Venture, Prospect and up',
    tags: ['gas', 'venture', 'prospect', 'harvesters'],
    body: `## Key points
- **Venture**: cheap starter with a gas harvesting bonus.
- **Prospect**: covert-ops cloak, so it can reach wormhole gas sites safely.
- Train **Gas Cloud Harvesting** to fit more and better harvesters.
- The full comparison is in the project doc linked under Sources.`,
  },

  // ---------------- Industry ----------------
  'reactions-locations': {
    summary: 'Where you can run reactions',
    tags: ['reactions', 'industry', 'tatara', 'athanor', 'low-sec', 'null-sec'],
    body: `## Key points
- Reactions need a **Refinery** (Athanor or Tatara) with a **reactor service module**.
- **Only in low-sec, null-sec or wormhole space**, not high-sec.
- Requires the **Reactions** skill and reaction formulas.`,
  },

  // ---------------- Skills & training ----------------
  'mining-implants-and-boosters': {
    summary: 'Implants and boosts that raise mining yield',
    tags: ['implants', 'mining', 'boosts', 'michi', 'highwall'],
    body: `## Key points
- Implants: **Michi's Excavation Augmentor** and the **Inherent Implants "Highwall" Mining** series.
- Fleet boosts: **Mining Foreman** bursts from a Porpoise, Orca or Rorqual add yield and other bonuses.
- Implants are lost if your pod dies, so match the cost to the risk.`,
  },
  'training-speed-boosters': {
    summary: 'Ways to train skills faster',
    tags: ['skills', 'implants', 'cerebral accelerator', 'remap', 'omega'],
    body: `## Key points
- **Omega** trains about twice as fast as Alpha.
- **Attribute implants** (+1 to +5) raise training speed for the matching attributes.
- **Cerebral Accelerators** give a temporary boost to all attributes.
- **Neural remap**: move attribute points towards your plan's primary and secondary attributes.`,
  },
  'bomb-deployment-training-progression': {
    summary: 'Training path for stealth bombers and bombs',
    tags: ['stealth bomber', 'bombs', 'skills', 'covert ops'],
    body: `## Key points
- Bombs are launched from **stealth bombers** (Manticore, Hound, Purifier, Nemesis) and need the **Bomb Deployment** skill.
- **Bombs can't be launched in high-sec.**
- The training order and times are in the chat.`,
  },
  'skill-snapshot': {
    tags: ['skills', 'character'],
    status: 'stub',
    body: docNote('skill list'),
  },

  // ---------------- Standings & missions ----------------
  'caldari-standing-agents-near-onnamon': {
    tags: ['standings', 'caldari', 'agents', 'faction warfare', 'sisters of eve'],
    body: `## Key points
- **Data center tag agents** turn in tags for standing.
- **Base vs effective standing**: effective standing includes your social skills (Connections, Diplomacy). Agents check effective standing.
- **Epic arcs** (e.g. the Sisters of EVE arc) give a big boost to a faction's standing.
- **Faction Warfare** enlistment is another, faster but riskier, route.`,
  },
  'mission-rewards-analysis': {
    tags: ['missions', 'rewards', 'isk per hour'],
    status: 'stub',
    body: '',
  },

  // ---------------- Strategy ----------------
  'isk-farming-strategy': {
    summary: 'Ways to make ISK and how they compare',
    tags: ['isk', 'income', 'strategy'],
    body: `## Options to compare
- **Mining / gas**: low risk in high-sec, scales with ships and boosts.
- **Exploration**: data and relic sites, wormhole gas.
- **Missions / anomalies / signatures**: combat income plus loot.
- **Trading / hauling**: needs ISK to start, low risk, takes market time.
- Judge them by **ISK per hour, risk, and how active you have to be**.`,
  },

  // ---------------- Tools & apps ----------------
  'eve-location-sharing': {
    summary: 'Sharing where you are with friends or corp',
    tags: ['bookmarks', 'fleet', 'sharing'],
    body: `## Key points
- **Fleet** shows members' locations and lets them warp to each other.
- **Shared bookmark folders**: put a bookmark in a folder your corp or friends can see.
- Drag a system or bookmark into chat to share a clickable link.`,
  },
  'eve-universe-activity-tools': {
    summary: 'Sites for seeing activity across New Eden',
    tags: ['dotlan', 'zkillboard', 'maps', 'intel'],
    body: `## Key points
- **DOTLAN EveMaps**: jumps, kills and NPC kills per system, plus sovereignty maps.
- **zKillboard**: kill history by system, player or corp. Good for checking whether an area is dangerous.
- The in-game **star map** can also show recent activity by system.`,
    links: [
      { label: 'DOTLAN EveMaps', url: 'https://evemaps.dotlan.net/' },
      { label: 'zKillboard', url: 'https://zkillboard.com/' },
    ],
  },
  'eve-time-app-timer-deletion-bug': {
    summary: 'Timers getting deleted in the EVE-time app',
    tags: ['eve-time', 'bug', 'timers'],
    status: 'stub',
    body: '',
  },

  // ---------------- Cosmetics & media ----------------
  'pacifier-design-sheet-image-edit': {
    tags: ['pacifier', 'concord', 'image'],
    status: 'stub',
    body: '',
  },
  'carmine-chrome-ship-personalization': {
    tags: ['skins', 'nanocoating', 'personalization'],
    body: `## Key points
- Apply **Carmine Chrome** as a **nanocoating** from the **Studio** tab of ship personalization.
- The chat also covers which order to apply SKIN licenses in.`,
  },
};
