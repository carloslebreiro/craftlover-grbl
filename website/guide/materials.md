# Materials and tests

## Material library

**File → Material library…** stores tried settings per machine, laser head, material, thickness and operation.

![Material library](/img/guide/library-en.webp)

- By default only presets for the current machine and laser head are shown. Untick the filter to see them all.
- **Apply to a layer:** in the layer's cut settings click **From library**, then **Apply** on a preset. Image presets only fit image layers, vector presets only vector layers.
- **Save:** **Save to library** in the cut settings, or **New preset** in the library. Presets can be edited, duplicated and deleted.
- **Import / Export** shares the library as a `.json` file. On import, presets with the same id are updated and new ones added.
- The library comes with starting presets for the Sculpfun S30 10W.

## Material test grid

**File → Material test…** makes a grid where every square has its own speed and power.

![Material test grid](/img/guide/test-grid-en.webp)

1. Choose **Filled squares** (engraving) or **Outlines** (cutting and scoring).
2. Set the speed range and steps (columns), the power range and steps (rows), the cell size, gap and passes.
3. With **Engrave the speed and power values**, labels are engraved on a separate low-power layer.
4. Click **Create**, frame it on a scrap of your material and run it.
5. Select the best square on screen. The Object tab shows its **Own settings**; click **Save as material preset**.

The test layers are put at the top of the layer list, so they run first. Delete them when you are done.

## Scan offset

When engraving in both directions, left-going and right-going lines do not line up exactly, so edges look soft or doubled. To fix it:

1. **File → Material test…** → cells **Scan offset (bidirectional)**.
2. Run it. Each cell is a set of vertical bars engraved both ways, with a different offset.
3. Look with a magnifier. In each speed column, select the cell whose bar edges are sharpest and click **Use this offset for this speed**.

The offsets are stored in the machine settings and used for every bidirectional engraving.

## Line interval test

**File → Line interval test…** engraves patches at different line intervals, to find the finest interval that still gives an even fill on your material.

## Kerf

In a line layer's cut settings, **Work out the kerf from a test cut**: cut a square with kerf 0, measure it with calipers and enter the designed and measured sizes. The app calculates the kerf.

## Starting settings for a 10 W diode laser

::: warning
Starting points only. Wood type, glue and moisture change the result. Test on a scrap piece and check the focus.
:::

| Job | Mode | Speed (mm/min) | Power | Passes |
|---|---|---|---|---|
| Cut 3 mm plywood or MDF | Line | 300–400 | 100 % | 1–2 |
| Cut 5 mm plywood | Line | 250–300 | 100 % | 2–3 |
| Cut 2 mm cardboard | Line | 1000–1500 | 80 % | 1 |
| Score lines on wood | Line | 3000 | 25–35 % | 1 |
| Fill-engrave text on wood | Fill | 4000–6000 | 30–45 % | 1 |
| Engrave a photo on wood | Image (Jarvis) | 3000 | 20–30 % | 1 |

::: tip Plywood does not cut through everywhere?
Plywood often has glue pockets and voids. Try more passes at a slightly higher speed (for example 400 mm/min × 3), focus about 1 mm into the material, keep the air assist on, and clean the lens.
:::
