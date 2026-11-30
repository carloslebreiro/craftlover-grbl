# Text, QR codes and serial numbers

## Text

Pick the **Text** tool (T) and click on the bed. In the dialog:

- **Font**: any font installed on Windows, or one of the **single-line (engraving) fonts**. Single-line fonts are burnt as one stroke per line: put them on a *Line* layer (score), not a *Fill* layer.
- **Size** in mm, **alignment** and **layer**.
- **Weld letters**: overlapping letters (script fonts) become one outline, so the joins are not cut or engraved twice.

To change the text later, double-click it on the canvas, or use **Edit text** in the Object tab.

## Text on a path

1. Select a text object and a shape, for example a circle.
2. Choose **Tools → Text on path…**
3. Set the position along the path (%), the distance from the path, and the side.

Ctrl+Z goes back to the straight text.

## QR codes

**Tools → QR code…** makes a QR code from a link, text, phone number or WiFi login (`WIFI:T:WPA;S:name;P:password;;`).

- Put it on a **Fill** layer.
- Squares smaller than about 0.5 mm are hard to scan. Make the code bigger or use a lower error correction.
- **Inverted** engraves the light squares, for materials that turn lighter when engraved (slate, black anodised aluminium, painted surfaces).
- Always test-scan the finished piece with your phone.

## Serial numbers, dates and names from a list

**Tools → Variable text…** fills in placeholders in any text or QR code:

| Placeholder | Becomes |
|---|---|
| `{serial}` | The serial number (start value, step and number of digits are set in the dialog) |
| `{date}` | Today's date |
| `{time}` | The time now |
| `{csv:Name}` | The *Name* column of the current row of a CSV file |

1. Write the placeholders in your text, for example `No. {serial}` or `{csv:Name}`.
2. In **Variable text…**, set the serial number or load a CSV file. Its first row must hold the column names.
3. Tick **After each finished job: next serial number and next row**.

Together with **Run times** in the Laser tab (see [Running a job](./running#running-the-same-job-several-times)), you can engrave a whole list of name tags one after another.
