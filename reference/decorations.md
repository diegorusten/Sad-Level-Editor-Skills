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
| `u,v` | Local image X/Y offset in pixels; default 0 |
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
universal rule about all images. For native and `s<number>` models without an
image declaration, use measured/catalogued geometry; otherwise report unknown
size/origin and do not make a size-dependent placement claim.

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
model-specific alignment. The key is the **complete model name**, e.g.
`c27439`, `s12`, or `stone`. Add an entry after the user supplies or verifies
measurement; never copy one model's offset to another.

- `canvas_origin`: [ox,oy], the world-aligned location of the untransformed
  image's top-left **relative to** decor x,y at u=v=r=0 and sx=sy=1.
- `size`: [width,height], allowed for previously measured native/approved site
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
from that XML, nominal/known visible corner coordinates, and world AABB(s).
Use `--point px py` for a pixel location measured from the image canvas top-left,
or `--place PX PY X Y` to calculate the decor x/y needed to put that image pixel
at world X,Y. Quote UIDs containing spaces. The helper reads the catalogue but
never changes the map. Unknown size or origin is reported, not invented.
Always run the existing XML validator after editing and test alignment in the
map editor when calibrated geometry is unavailable.
