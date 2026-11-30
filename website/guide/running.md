# Running a job

![Laser tab](/img/guide/laser-panel-en.webp)

## Connecting

In the **Laser** tab, pick the COM port and baud rate (115200 for almost every GRBL board) and click **Connect**. ⟳ rescans the ports. The **Console** tab shows the controller's replies; `error` and `ALARM` lines are red and come with a plain explanation. You can type G-code or `$` commands there.

## Moving the head

The **Move** tab has:

- **Jog** arrows with a step (0.1 to 50 mm) and speed. Click for one step; hold for a continuous move until you let go. The numeric keypad or Alt+arrow keys also jog.
- **⌂** goes to the work origin, **Set origin here** makes the current head position X0 Y0.
- **Fire** turns on a weak positioning beam. It switches itself off after the time set in the machine settings. Never leave it on one spot.
- **Air pump** on/off, to check that M8/M9 work.
- **Go to position** (X/Y), **Move laser to a click** (Alt+L), and **Saved positions** you can return to.

**Laser → Home** runs the homing cycle (only with limit switches). **Unlock $X** clears an alarm.

## Where the job runs

**Start from** in the Laser tab:

| Option | The design is placed… |
|---|---|
| Work origin | exactly where it is on screen, measured from the work origin (X0 Y0). For material in a fixed spot. |
| From the current laser position | around the laser head, using one of 9 anchor points (for example the centre). An orange outline on screen shows the area. For objects placed anywhere on the bed. |
| User origin | around a point saved with **Set at the laser head**. For a jig you use again and again. |

**When done**: return to the start, go to X0 Y0, or stay where the job ends.

**Run the selection only** runs just the selected objects (Start, Frame, Preview and Save G-code).

## Frame

**Frame** traces a rectangle around the job with a faint beam (or with the laser off, see the ☀ button next to it), so you can check the position.

- **Laser → Frame tight outline** follows the real outline of the design instead of a rectangle.
- **Continuous frame** keeps going round until you click **Stop frame**, so you can line up the material while it runs.

## Before it starts

The app refuses to start, with the reason, when:

- the machine is in Alarm or not idle;
- laser mode is off (`$32` is not 1);
- S max does not match `$30`;
- the toolpath, including overscan and travel moves, leaves the bed or the machine travel (`$130`/`$131`, checked when the machine was homed);
- a [checklist](./machine-setup#job-start-and-end-checklist) item is not ticked.

Then it asks you to confirm, with the number of lines and the estimated time.

## While it runs

- **Pause** holds the head; **Resume** continues.
- The **speed** and **power** buttons change the running job by ±10 % (Shift+click: ±1 %).
- The status bar shows progress, elapsed and remaining time.
- Manual commands are locked until the job ends.

## STOP

**STOP** (Ctrl+Break) holds the head, then resets the controller and switches the laser off. The position is kept. Afterwards:

- **Return to start** moves the head (laser off) back to where the job started.
- **Laser → Continue the stopped job…** opens the job in the preview window a little before where it stopped, so you can start again from there, for example after a power cut or a failed pass.

STOP is a software stop. Keep the machine's power switch within reach.

## Preview window

**View → Preview window** (Alt+P) plays the whole toolpath, travel moves included, with the estimated time, laser-on distance and travel distance. Drag the slider to any line and click **Start from here** to run from that point.

![Preview window](/img/guide/preview-en.webp)

## Running the same job several times

- **Run times** repeats the job, for example one piece after another. Choose **ask before each** to confirm that the next piece is in place, or a **wait** in seconds between runs.
- [Variable text](./text#serial-numbers-dates-and-names-from-a-list) moves on to the next number or CSV row for every run.
- **Jobs done** counts every finished job (kept after restarting); **Reset** sets it back to 0.

## G-code files and macros

- **File → Save G-code…** saves the job for another sender or an SD card.
- **File → Run G-code file…** (or drag a `.gcode`, `.nc` file onto the window) opens a G-code file in the preview window to check and run it. The same safety checks apply.
- **Laser → Macros** sends a few G-code lines with one click, for example air on or move to a parking spot. Ctrl+Shift+1…9 runs the first nine.
