# Seam-free wall joins

Apply by default whenever creating or reconnecting continuous `box` walls
unless the user explicitly requests non-overlapping joins.

## Texture-safe 10-unit grid

- Every textured `box` (material `m` other than `-1`) must have x, y,
  w and h as multiples of 10, so both ends of every textured edge align.
  Negative multiples are valid. Design rooms around this grid; do not
  round an existing room independently wall by wall and create gaps.
- Exempt `door` objects and black `box m="-1"` walls: position and size
  them freely, including precise collision/decoration contours.
- If art would require a textured wall at x=4, keep the wall at the
  intended snapped x=0 and move the art's visible edge by -4 map units.
  Adjust custom decor local u/v via the inverse transform (see
  [decorations.md](decorations.md)); move a native decor x/y instead.
  Never sacrifice the texture grid to match an image.

- Treat a wall as the rectangle `[x,x+w] × [y,y+h]`; Y increases downward.
  A shared edge of positive length without positive-area overlap is a visible
  seam candidate. Inspect straight, L, and T joins.
- Extend one wall slightly **into** the other, normally 10 map units for
  textured walls (one grid step), or 2 for unrestricted black walls when
  sufficient. Prefer extending the end of the
  narrower wall into a receiving wall whose shared edge covers that end.
- Example: A=(0,0,100,40), B=(100,0,100,40). Set A.w=110, giving 10 units
  of overlap; the combined outer rectangle stays (0,0,200,40).
- Extend left by decreasing x and increasing w by the same amount; extend
  right by increasing w. For top/bottom, use the equivalent y/h operations.
  Never increase wall thickness merely to create overlap.
- Verify the added strip is fully covered by the neighboring existing wall,
  so the union of their footprints and the intended exposed outline stay
  unchanged. Check again after mirroring, translating, or rounding positions.
  If only part of an edge is covered, extend the other wall if safe; if needed,
  split an unreferenced static wall so only the covered segment is extended.
  If no safe solution exists, flag the join instead of creating a protrusion.
- Preserve existing materials, wall UIDs and references, deliberate gaps,
  corner-only contacts, openings, platform widths, collision clearances,
  and movable doors. Do not merge walls, extend into playable space, or
  modify unrelated geometry simply to hide a seam.
- Review each affected textured wall for x,y,w,h divisible by 10 and each
  contiguous wall join for positive overlap and flush
  exposed surfaces before the normal XML validation. The XML validator checks
  syntax and references, not these geometric conditions.
- Run `node scripts/check-wall-grid.js map.xml` to list all off-grid textured
  walls. On existing-map edits, compare against the baseline and fix only
  affected/new walls unless the user asks to repair the whole map. The checker
  is read-only; it never snaps a wall automatically.
