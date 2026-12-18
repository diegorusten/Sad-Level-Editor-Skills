# 社区地图惯例 / Community map patterns

从大量玩家地图归纳的默认做法。用户没指定时照这些做。Defaults distilled from many community maps; use them unless the user asks otherwise. Action IDs are in [triggers/index.md](triggers/index.md).

## Mode presets

| Mode | Spawns / teams | Signature parts |
| --- | --- | --- |
| DM / FFA | 8 or 16 `player`, 2 teams by slot: odd `#player*N` `team="0"` (Alpha), even `team="1"` (Beta), so it also plays co-op/team | spawn kit (below); mirrored pickups |
| TDM / CTF / red vs blue | 2 even teams: alternate 0/1 by slot (or `12` Red / `13` Blue), spawn kit (below) | mirrored halves; CTF flag = a `gun` with slot 9, 0 projectiles, `null` sound |
| Parkour / jump | 8-16 `team="0"`, often low HP (130-200) | kill water/pushf under jumps, checkpoints, finish region + win chat message |
| Saw / trap puzzle | 4-16 `team="0"` | chained rooms; regions `use_on="4"`/`6` open doors (action 0); kill water; chat narration (42) |
| Sniper / weapon arena | 8-16 | one weapon type everywhere, custom gun stats, `he/port/sh_nades_count` |
| Selfboost / boost | 8-16, `213` impact damage 0, `453` no player collision | height HUD, reset key |
| Base / attack / co-op | `player` team 0 vs many `enemy` on another team | doors + timers, enemy waves moved with action 14 |
| Zombie infection | 12-16 humans `team="13"` (or 11), HP 300-750 | start timer → `107` random slot → infect: `33` team 12, `58` skin, `59` HP, `88` speed, `60` drop guns, `52`/`90`/`272`; claw = 0-power `gun` moved to the player (`15`); win loop checks every slot's team with `116` |
| Zombie survival / PvE waves | 4-16 `player` team 0 vs off-map `enemy` templates (`botaction="2"`) | waves by `28` clone into a spawn region or `14` move from a pool; enemy `ondeath` trigger adds money/score var; `286` XP at the end |
| Race | 8-64 `team="0"`, `453` no collision, `318` unhittable | countdown chat + timer, gate `door` opens, finish region announces the winner (`180` slot) |
| Deathrun / hide-and-seek | 16-64 players, HP 101-200 | one hunter/seeker team (or `enemy` runner) picked at start, traps on USE regions, lights `54`/`55` |
| Ghost vs civil / 1vN boss | e.g. 8 `char="12"` ghosts team 12 vs 8 civil snipers team 13 (HP 120-200); boss: 1 player HP 8000 vs 5 | asymmetric loadouts; boss gets custom gun stats |
| Battle royale | 16 players as 4 teams of 4 (`team` 1-4), HP 200 | spread spawn pods, loot `gun`s across the map, shrinking kill zone (`water`/`pushf` moved by door or region) |

Multiplayer is the default; use `enemy` bots only for PvE or when asked. Common to all: `char="-1"` (DM model) unless skins matter; `hea` = `hmax` (130-1000; 500/450/200/130 most common); spawns in a row 40-60 apart, left half `side="1"`, right half `side="-1"`; pickups `command="-1"`, `upg` 0 or 3; an `inf mark="sky"`. Mirror MP maps around x=0 when no axis is given.

**Teams:** use 2 teams alternating by slot unless the mode has one shared goal (saw, parkour, selfboost, race, hide-and-seek) or swaps teams by trigger (infection). **DM/TDM spawn kit:** one `gun_pistol` and one `gun_defibrillator` per player at the spawns (y = floor - 10), plus `<inf mark="dm_slots_on_spawn" forteam="1,6" />` (slots players may spawn with; pistol 1, defibrillator 6) and `<inf mark="dm_max_guns_on_spawn" forteam="2" />` (how many). Add slots to the list for richer loadouts.

## Geometry and look

- Snap to the floor top: actor `y` = floor `y` (editor snap); `gun` pickups `y` = floor `y` - 10.
- Walkable clearance (floor top to ceiling bottom) at least 85; rooms usually 160+, crawl gaps 85-100.
- Textured `box` (`m` ≠ `-1`): `x`, `y`, `w`, `h` multiples of 10. Black `m="-1"` collision and `door`s may be off-grid. Old maps break this rule; do not copy their off-grid walls.
- Textured walls/floors are 40-100 thick (thicker outer shell). Many maps build collision from black `m="-1"` boxes and draw the look with `bg` plus decor; give every playable room a `bg` behind it.
- **Backgrounds:** layer 3 levels, written in this order: (0) one full-map backdrop; (1) a fill per room or zone in a different material, so neighbouring areas read apart; (2+) small details on top (windows, beams, strips, screens, shadows `m="-1"` under platforms). Never give a large panel a higher number than the panels it should sit behind. Use 3-5 materials per map, picked by theme from the table.
- **Custom colour:** any `bg` takes `c="#RRGGBB"`, a colour multiplier. On `m="3"` (white) it gives exactly that colour (sky, team zones, glow, neon); on a texture it tints it (`#808080` darkens). Use it when no material fits the theme.

| `m` | Image | Looks like | Use for |
| --- | --- | --- | --- |
| 0 | panel_tile | light grey square tiles | generic interiors, labs; large fill |
| 1 | ground_tile | brown dirt | caves, mines, outdoor earth; best large cave backdrop |
| 2 | panel2_tile | sandy tan bricks | desert, temple, Usurpation base |
| 3 | white | flat white | custom colours with `c`; clean labs |
| 4 | slider_tile | narrow vertical rail | lift shafts, door tracks only (20-100 wide) |
| 5 | panel3_tile | teal hex tiles, green glow | sci-fi, alien, reactor rooms; medium panels |
| 6 / 7 / 8 | red / green / blue | flat bright colour | team zones, signs, accents; small |
| 9 | panel4_tile | rusty orange-black noise | lava or hell accents only; small, not nice large |
| 10 | panel5_tile | mid grey panels | bases, industrial halls; large fill |
| 11 | panel6_tile | light panels | clean rooms, windows, highlights |
| 12 | panel7_tile | near-black panels | dark rooms, shafts, contrast trims |
| 13 | panel8_tile | busy brown rock | rock patches and outcrops; not as a giant backdrop |
| 14 / 15 / 16 | pixel_wall / pixel_bg / pixel_open_door | retro blue bricks / grey blocks / vents | pixel-art maps only |
| -1 | none | shadow only | soft shadows under platforms and overhangs |

Theme picks (backdrop / fills / accents): cave or mine 1 / 13 patches, 12 / 4, `c`-tinted 3; military base 10 / 12, 0 / 11, 6-8; lab 0 or 3 / 11, 5 / 8; desert or temple 2 / 1 / 9; sci-fi 12 / 5, 10 / 3 + `c` neon; hell 12 + `c="#401010"` / 9 patches / 6; outdoor sky: 3 with `c` sky colour.
- Detail budget: community MP maps have roughly 60-300 `box`, 25-280 `bg`, 10-170 `decor` (medians about 140 / 100 / 45). Do not hand over a one-box-per-surface skeleton: layer several `bg` panels in 2-3 materials per room, add cover, crates (black `m="-1"` collision + decor art), ledges, and 2+ height levels.
- Lamps: `power` 0.2-0.4 (1 for bright), `flare="false"`, about 150-400 apart.
- Hazards: `water damage="1000"` (or larger) is an instant-kill zone; `damage="0"` is swimmable. A wide `pushf damage="1000"` under the map is the out-of-bounds kill floor. Conveyors/boosters: `pushf` `tox`/`toy` about 1.5-3; launch pads larger.
- Region `w="0" h="0"` is a point marker (teleport target, door stop, pointer). Unreferenced regions should have a `use_target`.

## Trigger idioms

- **Start:** `timer` `delay="0" maxcalls="1" enabled="true"` → setup trigger (settings: 51 zoom, 5 gravity, 59 HP, 213, 453, 288 key binds, 100 initial vars). Put client-local setup in a trigger with `execute="true"`.
- **Loop:** `timer` `delay="0"` (every frame) or `1`-`30`, `maxcalls="-1"`. Delays may be fractional. Start/stop loops with 25/26, restart a countdown with 44.
- **Toggle pair (edge detect, e.g. respawn):** trigger A (`enabled="false"`) checks a condition, acts, then `20` enable B, `19` disable A; B waits for the opposite condition and re-enables A. Read HP with 122.
- **Per-player dispatch:** in an `execute="true"` trigger, `137` sets `current_player` (0-based slot; slot k = the (k+1)-th `player` tag). Then repeat `123 current_player k` + one action on `#player*(k+1)`. For the player who touched a region / pressed USE: `180 slot` then `112`/`116` compares.
- **Pointer regions:** `80` move region to player (353 lower body), `84` offset Y, `118`/`119` read region X/Y into a var, `0` move a door to it (doors follow players).
- **Doors:** a `door` plus open/closed marker regions; `1` sets speed, `0` moves, `85` mutes. Auto-close: region `use_on="6"` → open + start timer; timer → close; `44` resets while occupied.
- **HUD text:** decor `model="text"`/`text2`/`text3`; `231` sets text from a var or string, `232` sets hex color, `298` fades.
- **Chat commands:** setup `156` registers a receiver trigger; in it `159` sayer slot, `160` text to var, `149` contains "-cmd", `116 == 1` then act.
- **Keys:** `288`/`289` bind press/release; key names like `K`, `G`, `NUMBER_3`.
- **Custom weapon:** 62 projectiles per shot, 64 power, 170 speed, 63 accuracy, 172 recoil, 175 projectile model, 301 projectile scale, 260 fire sound, 78 slot, 305 holster; 81 calls a trigger on fire; 300 snaps a decor to the gun.
- **Loops inside one tick:** `363` switch to self with a step counter guard (`102` add, `115` < limit).
- **Variables:** 100 set, 102 add, 103 multiply, 125 copy, 107 random 0..B-1; gates 116 (==), 117 (!=), 114 (>), 115 (<); `123 A B` runs the next action only if A == B; `365 A B` skips it if var A < var B. Add `inf mark="var_sync"` when vars must sync across clients.
- **Random pick:** `107 v N` (N = player count), then per slot `116 v k` → act on `#player*(k+1)`; re-roll if that slot is dead or empty (122 HP ≤ 0).
- **Kill non-allies in an area:** a hidden dummy `enemy` on the safe team + `11` (dummy, region). `24` explosion, `30` teleport everyone in a region.
- **Team-only regions:** `use_on` 9/11 Red USE, 10/12 Blue USE (with/without button), 13/14 Red/Blue player enters.
- **Lights / mood:** `54`/`55` lamp on/off, `193` sky color multiplier.
- **Messages:** 42 chat (color `#rrggbb`), 43 hint. Map credit/rules in chat at start.

## Naming

Editor-style uids are normal: `#player*1`, `#trigger*3`, `#region*7`, `#door*2`, `#timer*1`, `#gun*4`, `#light*5`, `#decor*9`. Use descriptive names (`#start`, `#loop`, `#open_gate`) for important logic.
