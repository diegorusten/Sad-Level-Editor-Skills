# 生成地图 / Generate a map

用用户的语言说明。XML 里的类名、字段名、动作 ID、引擎标记保持英文。Explain in the user's language; keep XML names and IDs in English.

## 步骤 / Steps

1. 读 [../reference/format.md](../reference/format.md) 和 [../reference/patterns.md](../reference/patterns.md)。Read format.md (coordinates, tag order, references) and patterns.md (mode presets, defaults, trigger idioms).
2. 定玩法。默认多人图；用户要单人或战役才做单人。Pick the mode. Default to multiplayer; make single-player only when asked. Then lay out rooms:
   - Actor `y` = floor `y`; guns 10 above it. Walkable clearance at least 85, rooms usually 160+. Walls 40-100 thick.
   - Textured walls on the 10-unit grid (x, y, w, h); black `m="-1"` walls and doors are free. Overlap textured joins by 10 (open [wall joins](../reference/wall-joins.md) only if a join is unclear).
   - Symmetric MP: mirror around x = 0 unless told otherwise. To copy the sample's door group, search [../examples/eric_gurt-level25_mp.xml](../examples/eric_gurt-level25_mp.xml) for `#opentrigger*1` / `#closetimer*1` / `#closetrigger*1` only.
   - Single-player / campaign (only when asked): use the table in [../reference/examples.md](../reference/examples.md) and search one level for a `uid` or `actions_N_type`.
3. 只开需要的资料。Open only what this map needs: one section of [../reference/entities.md](../reference/entities.md), one action category via [../reference/triggers/index.md](../reference/triggers/index.md), [../reference/enums/index.md](../reference/enums/index.md), [../reference/engine.md](../reference/engine.md) for `inf`.
4. 装饰：新图可以加，先用 bg、灯和原生装饰。Decorations: a brand-new map may have them. Prefer layered `bg`, lamps, and a few native decors; open [../reference/decorations.md](../reference/decorations.md) only when placing custom (`c`/`s`) art or scaling/rotating art.
5. 给被引用的对象写唯一 `#uid`，按 format.md 的类顺序写出整张图，空动作和默认值不写。Give referenced objects unique `#uid`s, write in format.md order, omit empty actions and needless defaults.
6. 运行 `node scripts/validate-level.js 地图.xml`（不要读 `schema.json`），不能有 `error` 或 `warn`；再运行 `node scripts/map-stats.js 地图.xml` 处理提示。Run the validator (no `error` or `warn` allowed), then `node scripts/map-stats.js map.xml` and fix its hints or say why they do not apply.

## 交给用户 / Hand back

说明怎么玩：出生点、队伍、触发器做什么。完整 XML 放代码块或写进指定文件，提醒在地图编辑器里打开。Explain how it plays (spawns, teams, what triggers do). Give the full XML in a code block or the named file, and say to open it in the map editor.
