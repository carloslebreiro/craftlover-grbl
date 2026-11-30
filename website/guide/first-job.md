# Your first job

This walk-through cuts and engraves a small coaster from 3 mm plywood. It takes about ten minutes the first time.

![The workspace](/img/guide/workspace-en.webp)

## 1. Connect the machine

1. Plug in the USB cable and switch the laser on.
2. In the right column, open the **Laser** tab. Pick the COM port, keep **115200**, and click **Connect**.
3. The status bar at the bottom right shows `Idle` when the machine is ready. If it shows `Alarm`, click **Laser → Unlock $X** (or **Home** if your machine has limit switches).

The app reads the controller's settings right after connecting. It warns you before a job if laser mode is off (`$32=0`) or if S max does not match `$30`.

## 2. Put something on the bed

- **Import** a file with **File → Import…** (Ctrl+I), or drag an SVG, DXF, PDF or image from Explorer onto the window.
- Or draw: pick the **Ellipse** tool (E), hold Shift and drag a 90 mm circle. Then add text with the **Text** tool (T).

Every colour in the design is a **layer**. The default layers are *Image engrave*, *Fill engrave*, *Score* and *Cut*. To move an object to another layer, select it and click a colour in the palette at the bottom.

## 3. Set speed and power

Double-click a layer in the **Layers** tab to open its **Cut settings**. Good starting points on a 10 W diode laser:

| Layer | Mode | Speed | Power | Passes |
|---|---|---|---|---|
| Fill engrave (text) | Fill | 6000 mm/min | 40 % | 1 |
| Score (fine lines) | Line | 3000 mm/min | 30 % | 1 |
| Cut 3 mm plywood | Line | 300 mm/min | 100 % | 1–2 |

Layers run from top to bottom, so the engraving is done before the coaster is cut free. For your own material, run a [material test](./materials#material-test-grid) once.

## 4. Place the job

In the **Laser** tab, **Start from** decides where the design lands on the bed:

- **Work origin**: exactly where it sits on screen, measured from the origin.
- **From the current laser position**: around the laser head, using one of 9 anchor points.
- **User origin**: around a point you saved earlier.

See [Running a job](./running#where-the-job-runs) for details.

## 5. Focus, frame, start

1. Focus the laser on the surface of the material (follow your machine's focus method).
2. Click **Frame**. The head traces the outline of the job with a faint beam. Move the material until it sits right.
3. Put on your laser glasses and click **Start**. The app checks the machine first and asks you to confirm.

While it runs you can **Pause** or press **STOP**. STOP holds the head first, then resets the controller, so the position is kept. Afterwards you can return to the start, or continue the stopped job from where it stopped.

::: tip Preview first
**View → Preview window** (Alt+P) plays the whole toolpath with an estimated time, so you can spot a wrong layer order before wasting material.
:::
