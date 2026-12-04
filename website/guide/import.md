# Importing files

Use **File → Import…** (Ctrl+I), or drag files from Explorer onto the window. Several files can be imported at once.

| Format | What you get |
|---|---|
| SVG | Vector paths at their real size (mm, in, pt or px units). Each stroke or fill colour becomes its own layer. A sheet of several parts is split up: each outline and the engraving inside it become a group, so every part moves as one piece. Text in an SVG must be converted to paths first (*Object to Path* in Inkscape). |
| DXF | Lines, polylines (with arcs), circles, arcs, ellipses, splines and blocks. Units are read from the file (`$INSUNITS`) and converted to mm. Loose lines that touch are joined into closed shapes. Each DXF colour becomes a layer. Text and hatches are skipped and listed in the console. |
| PDF, AI | Vector paths you can cut. Pure white shapes (page backgrounds) are left out. If a page also has live text or pictures, an image copy is added for engraving. |
| EPS | Converted to PDF with Ghostscript (install the 64-bit version), then handled like a PDF. |
| PNG, JPG, BMP, GIF, WEBP | An image to engrave. Transparent areas become white, and the white margin around the picture is trimmed. |

::: tip Text in PDF or SVG files
If text in a file cannot be cut, convert it to outlines in the design program (*Create Outlines* in Illustrator, *Convert to curves* in CorelDRAW, *Object to Path* in Inkscape) and export again.
:::

## Image tracing

Turn black-and-white artwork into cut paths:

1. Select the image.
2. In the **Object** tab, set **Threshold** and **Smoothing**.
3. Click **Trace**. A vector copy is placed on top of the image.

Tracing can leave tiny specks. **Edit → Select shapes smaller than…** selects them so you can delete them in one go.

## Cleaning up imported drawings

| Command | Use it for |
|---|---|
| **Arrange → Close open paths** | Joins line ends that almost touch, so shapes can be filled or cut cleanly. |
| **Arrange → Delete duplicates** | Removes lines that lie exactly on top of each other (common in DXF files), so they are not cut twice. |
| **Edit → Select open shapes** | Finds lines that are not closed, which cannot be filled. |
| **Arrange → Ungroup** (Ctrl+U) | Dissolves a group; an object that is not in a group is split into its separate shapes. |
| **Arrange → Break apart** (Alt+B) | Makes every single outline its own object, holes included. |

## Exporting

- **File → Export SVG…** and **Export DXF…** save the design for other programs.
- **File → Save processed image…** saves an image the way it will be engraved (after dithering).
- **File → Save G-code…** saves the job to run with another sender or from an SD card.
