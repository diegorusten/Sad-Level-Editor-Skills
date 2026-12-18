---
name: sad-level-editor-skills
description: >-
  Writes, repairs, and explains Sad Burst 2 / Plazma Burst 2 level XML for the map editor:
  walls, doors, regions, triggers, timers, characters, weapons, vehicles, decorations, and engine marks.
  Use when the user asks to create, generate, edit, fix, or optimize a Sad Burst 2,
  Plazma Burst 2, or PB2 map, including campaign levels, symmetric multiplayer or deathmatch,
  triggers, timers, regions, engine marks, decoration image placement, scaling, rotation, mirroring,
  offsets, or any level-editor parameter.
---

# Sad Level Editor

给 Sad Burst 2 / Plazma Burst 2 社区做地图用。对方只有地图编辑器，没有游戏代码。用用户的语言说明；类名、字段名、动作 ID、引擎标记保持编辑器里的英文。

For the Sad Burst 2 / Plazma Burst 2 community. The reader has the map editor only, not the game code. Explain in the user's language. Keep class names, field names, action IDs, and engine marks in the editor's English.

## 只读需要的 / Open only what the job needs

不要一次把 `reference/` 全读进来（有 532 个触发器动作）。Do not read all of `reference/` (532 trigger actions). Open a file only when the job needs it:

| 任务 Task | 打开 Open |
| --- | --- |
| 生成整张图 / Generate a whole map | [workflows/generate.md](workflows/generate.md) |
| 改现有 XML / Edit existing XML | [workflows/edit.md](workflows/edit.md) |
| 修复或优化 / Repair or tune | [workflows/repair.md](workflows/repair.md) |
| 某个类有哪些字段 / Fields of one class | that section of [reference/entities.md](reference/entities.md) |
| 某个动作的 ID 和参数 / One action's ID and parameters | [reference/triggers/index.md](reference/triggers/index.md), then that one category file |
| 队伍、武器、角色、材质 / Teams, weapons, characters, materials | [reference/enums/index.md](reference/enums/index.md) |
| 引擎标记 `inf` / Engine marks | [reference/engine.md](reference/engine.md) |
| 玩法预设和触发器套路 / Mode presets and trigger idioms | [reference/patterns.md](reference/patterns.md) |
| 新建或移动装饰 / Placing, resizing, or moving decorations | [reference/decorations.md](reference/decorations.md) |
| 新建或重接墙 / Creating or reconnecting walls | [reference/wall-joins.md](reference/wall-joins.md) |

**Decorations cost tokens.** Add new decorations only when the user asks for them or when building a brand-new map. Only then open `decorations.md`, `decoration-offsets.json`, or `native-decoration-geometry.json`, or run `scripts/decor-geometry.js`. Edits and repairs that do not touch decorations must not open them. Keep existing decorations, layers (`f`), and `__priority` unchanged unless asked.

**Multiplayer by default.** Make a multiplayer map unless the user asks for single-player or campaign. Only then use `examples/campaign/`.

写完或改完后运行 `node scripts/validate-level.js 地图.xml`；新图再运行 `node scripts/map-stats.js 地图.xml`。After writing or editing, run `node scripts/validate-level.js map.xml`; for a new map also run `node scripts/map-stats.js map.xml` and fix its hints or say why they do not apply. Do not read `reference/schema.json`. A new map is not done while the validator reports an `error` or a `warn`. When repairing an old map, handle every `error`; explain old-style `warn`s and leave them unless the user asked to modernize. The user opens the XML in the map editor.

## 硬性约定 / Rules

- 地图是一串自闭合标签，没有根节点，按 format.md 的类顺序。A map is a sequence of self-closing tags, no root element, in the class order of [format.md](reference/format.md).
- Y 向下。人站在地面上时 `y` 等于地面的 `y`；地上的枪比地面高 10。Y increases downward. A standing actor's `y` equals the floor's `y`; a gun pickup sits 10 above it.
- 能走的地方地面到天花板至少 85。Any walkable space needs at least 85 units from floor top to ceiling bottom (rooms usually 160+).
- 有材质的墙（`m` 不是 `-1`）的 `x`、`y`、`w`、`h` 必须是 10 的倍数（含 0 和负数），否则贴图错位。黑墙 `m="-1"` 和门不受限。Textured walls (`m` other than `-1`) must have `x`, `y`, `w`, `h` all multiples of 10 (0 and negatives included) or the texture breaks. Black walls `m="-1"` and doors are exempt. Overlap joining textured walls by 10 so no seam shows.
- 引用用 `uid`。没有目标写 `-1`。被引用的对象必须真有这个 `uid`。Refer to objects by `uid`; `-1` means none; the target must exist.
- 动作字段是 `actions_N_type`、`actions_N_targetA`、`actions_N_targetB`，空槽不写；一个触发器最多 100 个，超出用 `363` 接到续接触发器。Action fields are `actions_N_type/targetA/targetB`; omit empty slots; at most 100 per trigger, chain more with action `363`.
- `timer` 的 `delay` 单位是帧，`30` 约 1 秒。A timer's `delay` is in frames; `30` is about 1 second.
- 官网自定义图 `c数字` 要有 `<image>`；本站装饰 `s数字` 只放在 `decor` 的 `model` 上。`c<number>` needs an `<image>` tag; `s<number>` belongs only on a `decor` `model`.
- `engine_mark` 的 `forteam` 以 [reference/engine.md](reference/engine.md) 为准，不要只看 `enums/engine-mark.md`。For `engine_mark` / `forteam`, use engine.md, not `enums/engine-mark.md`.
- 不要手改 `reference/` 里带生成标记的文件。Do not hand-edit generated tables in `reference/`. After regenerating them, restore the two lines at the top of `enums/engine-mark.md` that point at `engine.md`.
