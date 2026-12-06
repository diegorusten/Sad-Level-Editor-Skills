# Seam-free wall joins

Apply by default whenever creating or reconnecting continuous `box` walls
unless the user explicitly requests non-overlapping joins.

- Treat a wall as the rectangle `[x,x+w] × [y,y+h]`; Y increases downward.
  A shared edge of positive length without positive-area overlap is a visible
  seam candidate. Inspect straight, L, and T joins.
- Extend one wall slightly **into** the other, normally 2 map units (or the
  smallest effective compatible overlap). Prefer extending the end of the
  narrower wall into a receiving wall whose shared edge covers that end.
- Example: A=(0,0,100,40), B=(100,0,100,40). Set A.w=102, giving 2 units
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
- Review each affected contiguous wall join for positive overlap and flush
  exposed surfaces before the normal XML validation. The XML validator checks
  syntax and references, not these geometric conditions.
