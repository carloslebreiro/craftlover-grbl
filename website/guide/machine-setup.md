# Machine setup

Open the machine settings from **Laser → Machine settings…** or the ⚙ button in the toolbar.

![Machine settings](/img/guide/machine-en.webp)

## Several machines

The row at the top of the dialog holds your machine profiles:

- **Machine list**: switch to another machine. You can also switch from **Laser → Machine: …**.
- **＋ Add machine…** opens the [setup wizard](./#_3-first-start): pick a model from the list or enter the size by hand.
- **🗑** removes the current profile (at least one stays).
- **⇩ Read from machine** (while connected) takes the work area (`$130`/`$131`), S max (`$30`) and G0 speed (`$110`/`$111`) from GRBL. If laser mode is off it offers to turn it on (`$32=1`).

Switching is locked while a job runs. The material library filters its presets by the machine and laser head names, so each machine sees its own settings.

## Machine

| Setting | What it does |
|---|---|
| Machine, Laser head | Names, used to filter the material library. |
| Bed W×H | The work area. Jobs that go outside it are refused. |
| S max ($30) | Must match `$30` on the board (usually 1000). The app checks this before every job. |
| Air assist (M8/M9) | Switch the air pump with M8/M9. Untick it if your firmware rejects M8. Each layer then chooses air on or off. |
| Travel speed G0 | Used for time estimates. Read automatically from `$110`/`$111` when you connect. |
| Home after connecting | Sends `$H` after connecting. Only for machines with limit switches (`$22=1`). |

## Framing and positioning beam

| Setting | What it does |
|---|---|
| Frame speed | How fast the head traces the frame. |
| Frame power | Power of the visible frame beam (1 % shows a dot without marking). The ☀ button next to **Frame** switches between a visible beam and laser off. |
| Fire power | Power of the positioning beam (**Fire** button in the Move tab). |
| Fire auto-off | The positioning beam switches itself off after this many seconds (10–300). |

## Engraving: scan offset

When engraving in both directions, the burn lags slightly behind the head, so the edges of left-going and right-going lines do not line up. Measure it once with **File → Material test → Scan offset**, then save the sharpest cell for each speed. The table here lists the saved offsets. See [Materials and tests](./materials#scan-offset).

## Rotary

For cups and bottles. See [Rotary and special tools](./rotary).

## Job start and end, checklist

- **Start G-code / End G-code** are sent at the start and end of every job, for example to switch on a fan.
- **Checklist**: one line per item (glasses on, air on, door closed…). Every item must be ticked before a job starts. Leave it empty for no checklist.

## GRBL settings

**Laser → GRBL settings ($$)…** lists every controller setting with a plain explanation, and lets you change them. The settings that matter most for a laser:

| Setting | Should be |
|---|---|
| `$32` laser mode | `1` |
| `$30` max spindle speed | the same as S max in the app |
| `$130`, `$131` max travel | the real work area in mm |
| `$22` homing | `1` only if the machine has limit switches |
