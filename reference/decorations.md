# Decoration geometry and placement

Use this reference for placing, resizing, rotating, mirroring, or moving decorations
with rooms. The user's calibration map is
[`examples/decoration-calibration.xml`](../examples/decoration-calibration.xml).
It contains manually fitted doors around decorations, including separate tests of
positive/negative scale, offset, and rotation. The doors are measuring guides,
not automatically generated image collision geometry.
The sample preserves the editor export's `door mute="false"` fields. The
existing validator does not recognize that door field; this is an upstream
schema discrepancy in the calibration input, not a decoration-placement error.

## Fields

| Field | Meaning / default |
| --- | --- |
| `model` | Native name, site decor `s<number>`, or custom image `c<number>` |
| `x,y` | World position of the decoration's transform origin; not necessarily the visible top-left |
| `u,v` | Local image X/Y offset in pixels for custom/site bitmap decorations; default 0. Native artwork ignores these. |
| `sx,sy` | Signed X/Y scale; default 1; negative values mirror along the corresponding local axis |
| `r` | Rotation in degrees; default 0; positive rotates clockwise on the Y-down map |
| `f` | 0 behind, 1 in front, 2 in front and glow (decor only); does not change geometry |
| `attach` | Movable UID or `-1`; preserve attachment and move its associated geometry together |
| `text` | Text placeholder; unrelated to placement |

### Get image size before calculating placement

For every custom `model="c<ID>"`, find the **matching** `<image id="ID" width="W" height="H" />`
in the actual map XML. Strip the leading `c` only for this lookup, and read the numeric
width and height there. These are the unscaled image's pixel dimensions.
Do not use a different image's dimensions, a door's bounding rectangle, or guess.
Multiple instances of one custom image share its single image declaration.

Example: `c27439` is 510 × 818 and `c27440` is 309 × 708 in the calibration map.
The declaration does not give the visible silhouette, transparent margins, or
model-specific origin/pivot. The custom images in this example appear to start
near their untransformed `x,y`; that is a **nominal canvas origin**, not a
universal rule about all images. For `s<number>` use its measured catalogue
dimensions; native models use the separate native geometry table below.

## Default selection, sizing and alignment

1. Select custom/site images by `name` or `aliases` in
   [decoration-offsets.json](decoration-offsets.json), not guessed IDs.
   If creating a new custom image entry, use its verified dimensions and
   insert the matching image declaration. Assign described new decorations
   unique UIDs `#<catalogue name>*<unique number>`, e.g. `#Football*1` and
   `#Football*2`. Strip only a leading # from the catalogue name; keep its
   other characters and append the unique number. Escape XML attributes.
   Preserve existing UIDs and references on edits unless renaming is requested.
2. Use **100 map units = player height**. The native image resolution is
   not the intended world size. Choose a plausible target visible size by
   object role and room dimensions before writing sx/sy. For example:
   - Column: visible height = interior floor Y minus ceiling Y; align its
     bottom to the floor and its top to the ceiling. Choose thickness
     appropriate to the room. Stretch only as needed.
   - Football: about 12-18 units diameter (a small fraction of player height).
   - Stairs: normal human proportions; individual risers about 10-20 units
     and treads about 20-30 units, adapted to usable map movement and grid.
     Scale a staircase image to the actual rise/run; visually align steps
     and add traversable collision only where wanted.
   - Other objects: estimate size by function relative to a 100-unit
     player, preserve aspect ratio by default; avoid oversized props.
3. Prefer measured `visible_bounds` for every size/position calculation,
   even when right/bottom equals the full canvas size. Use canvas bounds
   only as an explicitly approximate fallback if visible bounds are unknown.
   A fully transparent image cannot be visually fitted.
   For upright artwork, visible width = right-left, height = bottom-top.
   For desired width W or height H, use |sx|=W/visibleWidth or
   |sy|=H/visibleHeight. For aspect-preserving resizing use the same
   magnitude on both axes (preserve mirror signs). For rotated artwork,
   recompute transformed AABB and scale to the appropriate world dimension.
4. **After sizing**, align the transformed visible edge to the floor, ceiling
   or wall; do not align transparent margins, or assume the anchor is the
   artwork boundary. For a fixed anchor and nonzero signed scales, an
   intended world displacement (dx,dy) becomes local offset adjustments
   du=(cos(r)*dx+sin(r)*dy)/sx,
   dv=(-sin(r)*dx+cos(r)*dy)/sy (r in radians for trig).
   E.g., if a visible edge is at x=4 but a textured wall must be at x=0,
   shift the custom artwork -4 world units: at r=0 and sx=1 set u'=u-4.
   At sx=2 use u'=u-2. For native art, adjust the decoration x/y instead.
   Keep wall x,y,w,h multiples of 10; doors and black walls are exempt.

## Native game decorations (not custom images)

Use the native enum [decor-model-native.md](enums/decor-model-native.md) for
valid model labels, and [native-decoration-geometry.json](native-decoration-geometry.json)
for their scale-1 geometry. Do not create an image declaration for native
models or look for their origin in the custom-image catalogue.
Native decorations have a built-in registration point (usually the middle
of the picture, but some lamps, trees, flags, and other sprites use a different
pivot). Prefer the exact registered pivot in the native table to an assumed
center. Their sprite artwork cannot be moved by u/v; use x/y instead.
They can be resized, rotated, and mirrored, e.g. sx=-2 means horizontally
flipped at twice the original width. The signed-scale transform still applies.

The table was derived from the supplied decorations.js frame rectangles and
registration positions, the matching local decorations.png transparency and
the renderer's label/frame mapping. Atlas coordinates are 4x game scale:
`size=[frameWidth/4,frameHeight/4]`,
`canvas_origin=[-regX/4,-regY/4]`. Visible bounds are nonzero-alpha
pixel-edge bounds within the frame, divided by 4. All these geometry values
are in map units at sx=sy=1. Empty/animated-only frames are not assigned
invented sizes; inspect them in the editor. Animated effects can extend
beyond the static sprite's measured envelope.

## Transform

Let `(px,py)` be a point in model-local coordinates at default scale/rotation/offset,
relative to the decoration anchor. For a pixel point in the image, add the
model-specific canvas-origin offset first (see catalogue below).

```text
lx = sx * (px + u)
ly = sy * (py + v)
theta = r * pi / 180
X = x + cos(theta)*lx - sin(theta)*ly
Y = y + sin(theta)*lx + cos(theta)*ly
```

In particular, at r=90: `X = x - sy*(py+v)`, `Y = y + sx*(px+u)`.
Apply offsets in local coordinates, then signed scale, then rotation, then
world translation. Do not add u/v directly to world x/y after rotation.
For fractional or non-unit scale combined with nonzero offsets, this formula is
the working affine model: the example proves sign reversal and rotation of
offsets, but does not independently test their magnitude under fractional scale.
Verify a combined non-unit-scale/offset placement in the editor before using it
as exact calibration.

For a canvas of size W,H and local origin ox,oy, transform all four corners:
`(ox,oy)`, `(ox+W,oy)`, `(ox+W,oy+H)`, `(ox,oy+H)`.
The min/max X/Y give the world axis-aligned bounding box (AABB). Never use just
`x + W*sx` / `y + H*sy` for rotated or mirrored decorations.
The AABB is a canvas envelope, not necessarily opaque pixels or collision.
For exact wall fitting, use a calibrated visible bound, an actual editor image,
or the same decoration and matching door guides from the sample.

To put a known local point P at desired world point Q, compute its transformed
offset with x=y=0, then set `(x,y) = Q - transformedOffset`. Keep existing u/v,
r, sx/sy unless the requested edit changes them. Do calculations before rounding;
round final positions only to suitable editor precision.

## Evidence from the example

For the baseline capsule, the left-side guide is x=26, y=-4, w=19, h=766
relative to the decor anchor (0,0). Compare the matching guide in the other
cases by subtracting each decoration's x,y:

| Case (decoration UID suffix) | Relative guide x,y | What it establishes |
| --- | --- | --- |
| `capsule` | 26, -4 | Untransformed reference |
| `capsule_100offsetX` | 126, -4 | u=100 moves +100 X |
| `capsule_100offsetY` | 26, 96 | v=100 moves +100 Y |
| `capsule-1` | -44, 5 | sx=-1 mirrors about anchor |
| `capsule-1Y` | 27, -759 | sy=-1 mirrors about anchor |
| `capsule180DEGREES ROTATION` | -44, -764 | Rotation is about anchor |
| `capsule90DEGREES ROTATION` | -774, 6 | +90° sends local +Y left |
| `capsule90DEGREES ROTATION_-1SCALEY` | 4, 8 | +90° with vertical mirror |
| `capsule90DEGREES ROTATION_-1SCALEY*1` | 104, 108 | u=v=100 with sy=-1 and r=90 shifts guide exactly (+100,+100) |
| `capsule90DEGREES ROTATION_-1SCALEX` | -762, -43 | +90° with horizontal mirror |
| `capsule90DEGREES ROTATION_-1SCALEX*1` | -762, 7 | u=-50 with sx=-1 and r=90 shifts guide exactly (0,+50) |

The 0.5-scale instance has a nominal canvas of 255 × 409. Its guide thicknesses
were changed manually, so do not derive a scale ratio from a single door.
All 66 corresponding guide rectangles in the two 45° copies are translated
(-1275,+186), whereas their anchors differ (-1275,+36). The implied local-offset
world shift is (0,+150), close to the affine prediction (0,+141.42) for u=v=100.
Treat the guides as manually fitted with tolerance, not quantized exact image
corners. The 90° paired tests are stronger evidence for transform order.

## Catalogue for future per-image calibration

Read [decoration-offsets.json](decoration-offsets.json) only when you need
custom model selection or alignment. The key is the **complete model name**,
e.g. `c27439` or `s12`. Native models use the separate native table.
Add an entry after the user supplies or verifies
measurement; never copy one model's offset to another.

- `canvas_origin`: [ox,oy], the world-aligned location of the untransformed
  image's top-left **relative to** decor x,y at u=v=r=0 and sx=sy=1.
- `name`, `aliases`: semantic catalogue labels for selection and UID naming.
- `size`: [width,height], allowed for previously measured approved site
  models, not a replacement for a custom image declaration.
- `visible_bounds`: [left,top,right,bottom] in original image pixel coordinates,
  i.e. relative to its canvas top-left; null when unknown.
- `status`: "measured" or "provisional"; `notes`: source and limitations.

For a newly supplied measurement, record the model, its dimensions (when known),
its origin, and optionally visible bounds. To recover the local coordinates of
a pixel observed at world Q, subtract (x,y), inverse-rotate by -r, divide each
component by its signed scale, then subtract (u,v). This requires nonzero scale.
Calibrate using a marked corner on an untransformed instance whenever possible.

## Move or mirror with a room

- Translation (dx,dy): add dx/dy to x/y. Preserve all local transform fields.
  Move the associated doors, attachments, and other room entities by the same
  displacement. Don't associate every nearby door blindly; use UIDs/logic and
  the actual tested guide geometry.
- Horizontal reflection about world X=A: set `x'=2*A-x`, `y'=y`,
  `r'=-r`, `sx'=-sx`, `sy'=sy`; keep u/v unchanged. This reflects the entire
  affine geometry, including its offsets, not just the anchor. A door rectangle
  mirrors as `x'=2*A-x-w`, with y,w,h unchanged. Preserve references and layer order.
- For rotated arbitrary shapes, do not turn axis-aligned door rectangles into
  enlarged solid AABBs automatically (can obstruct passages). Inspect or refit
  collision pieces as needed. Do not copy measuring doors into a real level
  unless collision/enclosure is explicitly desired.

## Geometry helper

Run `node scripts/decor-geometry.js map.xml [uid]` to get custom-image dimensions
from that XML, native geometry from the separate table, nominal/known visible
corner coordinates, and world AABB(s). Use `placementBounds` (visible first).
Use `--point px py` for a pixel location measured from the image canvas top-left,
or `--place PX PY X Y` to calculate the decor x/y needed to put that image pixel
at world X,Y (native coordinates are unscaled map units, not atlas pixels).
`--fit-height H` or `--fit-width W` returns new aspect-preserving signed sx/sy
for the selected visible world dimension, plus the resulting geometry.
`--shift-offset DX DY` returns u/v for custom decorations and x/y for native
decorations. Apply the values to the tag; recalculate alignment after resizing.
Quote UIDs containing spaces. The helper reads the catalogue but
never changes the map. Unknown size or origin is reported, not invented.
Always run the existing XML validator after editing and test alignment in the
map editor when calibrated geometry is unavailable.
