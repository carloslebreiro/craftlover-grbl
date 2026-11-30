# Supported machines

CraftLover GRBL talks to **GRBL 1.1** controllers over USB (grblHAL boards should work too). That covers most open-frame diode lasers. The setup wizard has these machines built in:

| Brand | Model | Laser | Work area (mm) |
|---|---|---|---|
| Sculpfun | S9 | 5.5W | 410 × 400 |
| Sculpfun | S10 | 10W | 410 × 400 |
| Sculpfun | S30 | 10W, 5W | 410 × 400 |
| Sculpfun | S30 Pro | 10W | 410 × 400 |
| Sculpfun | S30 Pro Max | 20W | 410 × 400 |
| Sculpfun | S30 Ultra | 33W, 22W, 11W | 600 × 600 |
| Ortur | Laser Master 2 Pro | 10W, 5.5W | 400 × 430 |
| Ortur | Laser Master 3 | 10W | 400 × 380 |
| Ortur | Aufero Laser 2 | 10W, 5W | 390 × 390 |
| Atomstack | A5 Pro | 5W | 410 × 400 |
| Atomstack | A10 Pro | 10W | 410 × 400 |
| Atomstack | A20 Pro | 20W | 400 × 400 |
| Atomstack | S20 Pro | 20W | 400 × 400 |
| Atomstack | X20 Pro | 20W | 400 × 400 |
| Creality | Falcon (CR-Laser) | 5W, 10W | 400 × 415 |
| Creality | Falcon2 | 22W, 12W | 400 × 415 |
| Longer | Ray5 | 10W, 5W, 20W | 400 × 400 |
| Two Trees | TTS-55 | 5.5W | 300 × 300 |
| Two Trees | TTS-10 Pro | 10W | 300 × 300 |
| Comgrow | Z1 | 10W, 5W | 410 × 400 |
| xTool | D1 Pro | 10W, 20W, 5W | 430 × 390 |
| CNC | 3018 + laser | 5.5W | 300 × 180 |

Work areas are the makers' published sizes and can differ between versions. Connect the machine and click **Read from machine** in the machine settings to use the real values from GRBL (`$130`, `$131`).

## Machine not in the list?

Choose **Other (GRBL)** in the setup wizard and type the work area. Anything that speaks GRBL 1.1 over a serial port will work, as long as:

- **Laser mode is on** (`$32=1`). The app checks this before every job and can turn it on for you.
- **S max** in the app matches `$30` on the board (usually 1000).

Know a machine that should be on the list? [Tell us](https://github.com/craft-lover-lab/craftlover-grbl/issues) its model and work area.

::: warning Not supported
Machines with their own closed firmware that do not speak GRBL (for example Glowforge, or xTool models used only through xTool Creative Space) cannot be driven by this app.
:::
