# Troubleshooting

## Connection

| Problem | Fix |
|---|---|
| No COM port is listed | Use a USB cable that carries data, not only power. Install the CH340 or CP210x driver, then click ⟳. Close other programs that may hold the port (LightBurn, LaserGRBL). |
| Connected, but no reply | Check the baud rate (115200 for almost all GRBL boards). Unplug the cable, plug it in again and reconnect. |
| The connection drops during a job | Use a short, good USB cable away from the motor wires, and turn off USB power saving in Windows. |

## The machine

| Problem | Fix |
|---|---|
| `ALARM` | Read the explanation in the console. Click **Unlock $X**, or **Home** if the machine has limit switches. |
| The app refuses to start the job | The message says why: alarm, laser mode off, S max mismatch, job outside the bed. Fix that point; there is no "start anyway". |
| "Laser mode is off" | Send `$32=1` (or use the button in Machine settings → Read from machine). Without it the laser burns spots at corners and stays on during travel. |
| "S max does not match" | Make S max in Machine settings equal to `$30`, or send `$30=1000` to match the app. |
| The laser does not fire | Check `$32=1` and S max, the layer power, and that the layer's **Output** is ticked. |
| Home does nothing or raises an alarm | Homing needs limit switches and `$22=1`. Without switches, set the origin with **Set origin here** instead. |

## Results

| Problem | Fix |
|---|---|
| Cuts do not go all the way through | Check the focus and clean the lens. Use more passes, slower speed, air assist. Plywood has glue pockets: see the tip in [Materials and tests](./materials#starting-settings-for-a-10-w-diode-laser). |
| Edges of engravings look soft or doubled | Measure the [scan offset](./materials#scan-offset), or turn off **Bidirectional**. |
| Stray dots on a white background | Lower **White background from** in the image settings (for example 240). |
| Photo engraving too dark | Lower the power, raise the gamma, or use a larger line interval. |
| Engraving stutters | Lower the speed (about 3000 mm/min) or use a larger line interval. Turn on **Fast blank gaps (G0)** for designs with lots of empty space. |
| The job lands in the wrong place | Check **Start from** in the Laser tab and frame before starting. Check the belts for slipping. |
| Parts are slightly too small | Set the layer **Kerf** (see [Kerf](./materials#kerf)). |

## Files

| Problem | Fix |
|---|---|
| Text in a PDF or SVG cannot be cut | Convert the text to outlines in the design program and export again. |
| EPS shows a Ghostscript error | Install 64-bit Ghostscript and restart the app. |
| DXF parts are not closed | **Arrange → Close open paths**, then **Delete duplicates**. |

## Updates

**Help → Check for updates…** checks GitHub for a new version. Updates download in the background and install when you click **Restart and install** (never while a job runs). If the update fails, download the installer from the [releases page](https://github.com/craft-lover-lab/craftlover-grbl/releases/latest) and install it over the old version; your settings are kept.

Still stuck? [Report a problem](https://github.com/craft-lover-lab/craftlover-grbl/issues) with the console lines and your machine model.
