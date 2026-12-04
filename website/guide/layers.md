# Layers and cut settings

Every colour in the design is a layer with its own settings. The **Layers** tab lists them:

- Layers run **from top to bottom**. Drag a row to change the order. Keep the outer cut last, so parts do not shift while they are being engraved.
- **Output**: untick to skip the layer (Start, Frame and Save G-code ignore it).
- **Show**: hide the layer on the canvas. Hidden layers still run while Output is on.
- **Air**: air assist for this layer (needs *Air assist (M8/M9)* in the machine settings).
- Click a row to make it the current layer (new shapes go there). Double-click it for the **Cut settings**. Right-click for more: copy and paste settings, select its objects, output only this layer, and so on.
- **＋** adds a layer. **Defaults** puts back the four default layers.

![Cut settings](/img/guide/cut-settings-en.webp)

## Modes

| Mode | Use it for |
|---|---|
| **Line** (cut / score) | The laser follows the outlines. For cutting through and for fine lines. |
| **Fill** (vector engrave) | The inside of closed shapes is engraved line by line. For text and logos. |
| **Image** | A picture is engraved dot by dot. See [Image engraving](./images). |

## Settings for every mode

| Setting | Meaning |
|---|---|
| Speed (mm/min) | Slower burns deeper. |
| Power (%) | Percentage of S max. |
| Passes | How many times the layer runs. More passes for thick material. |
| Air assist | Switch the air pump on for this layer. |
| Constant power (M3) | Off (default): dynamic power M4, the laser gets weaker when the head slows down in corners. On: full power even in corners. Some diode lasers cut more evenly with M3. |

## Line layers (cutting)

| Setting | Meaning |
|---|---|
| Kerf (mm) | The beam width. Closed paths are offset by half of it, so parts come out at their real size. **Work out the kerf from a test cut** calculates it from a measured part. |
| Holding tabs | Small uncut gaps per shape, so parts stay in the sheet until you snap them out. |
| Lead-in | Closed cuts start this far away on the scrap side, so the pierce mark is not on the finished edge. |
| Overcut | Closed cuts run this far past their start, so start and end meet cleanly. |
| Perforate | Dashed cut (burn, skip, burn…) for tear-off and fold lines. |

## Fill and image layers (engraving)

| Setting | Meaning |
|---|---|
| Line interval (mm) | Distance between scan lines; also shown as DPI. 0.1 mm (254 DPI) is typical. |
| Overscan (mm) | The head runs past each line by this distance, so the speed is even at the edges. |
| Bidirectional | Engrave both left and right, about twice as fast. If edges look soft, measure the [scan offset](./materials#scan-offset). |
| Fast blank gaps (G0) | Long blank stretches inside a line are crossed at travel speed. Much faster for designs with lots of empty space. |
| Smart scan direction | Hollow and thin shapes (frames, rings, outlines of stars and hexagons, tall narrow shapes) are split into parts, each engraved along X or Y, whichever is faster: the head no longer sweeps across the empty middle. On by default; works with scan angle 0 and no cross-hatch. (Fill layers) |
| Scan angle, Cross-hatch | Direction of the fill lines; a second pass at 90° gives a darker, more even fill. (Fill layers) |
| Trace outline after fill | Traces the edges once after filling, for crisp edges. (Fill layers) |
| Fill all at once | Scans all objects of the layer together, line by line across all of them. Off: one object after another. (Fill layers) |

## Sub-layers

A layer can have **sub-layers**: more operations on the same objects, run right after it. For example, a fill layer with a line sub-layer engraves a shape and then cuts its outline, without copying the shape.

## Per-object settings

In the **Object** tab, one object can have its own **Power %** (of the layer power) and **Cut order** inside its layer (lower numbers run first). Material-test squares use **Own settings**: their own speed and power.

## Cut order

**Laser → Optimisation settings…** controls the order of cut and score lines:

| Option | Effect |
|---|---|
| Reduce travel moves | The nearest path runs next. |
| Cut inner shapes first | Holes and inner parts are cut before the outline around them, so nothing drops or shifts. Keep this on for cutting. |
| Choose the best start point / direction | Shapes start at the corner nearest the head; open lines may run from either end. |
| Finish one object before the next | All paths of one object are cut before moving on. |
| Remove overlapping lines | A shared edge is cut only once. |

## Material library and colour defaults

- **From library** applies saved settings to the layer, **Save to library** stores them. See [Materials and tests](./materials).
- **Default for this colour**: new layers of this colour (from imported files or the palette) start with these settings.
