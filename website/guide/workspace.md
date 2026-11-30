# The workspace

![The workspace](/img/guide/workspace-en.webp)

| Area | What is there |
|---|---|
| Menu bar | File, Edit, Arrange, Tools, View, Laser, Help. |
| Toolbar | New, open, save, import, undo/redo, *Preview path*, machine settings, export G-code, preview window, **Frame**, **Start**, **STOP**. |
| Left toolbar | Drawing and editing tools. |
| Property bars | Position, size, rotation, flip, alignment and arrange buttons for the selection. |
| Canvas | The machine bed with a 10 mm grid. X0 Y0 is the bottom-left corner. |
| Palette | Colours at the bottom: click one to move the selection to that layer. **T1** and **T2** are tool layers that never go to the laser. |
| Right column | Top: **Layers** and **Object** tabs. Bottom: **Laser**, **Move** and **Console** tabs. Drag the bar between them to resize. |
| Status bar | Head position, selection size, machine state. |

## Tools

| Tool | Key | How to use it |
|---|---|---|
| Select | V, Esc | Click to select, Shift/Ctrl+click to add or remove. Drag left→right selects what is fully inside the box; right→left selects everything the box touches. |
| Edit nodes | N | Drag nodes to move them, Delete removes a node, double-click a line to add one. |
| Pen (polyline) | L | Click to add points; double-click or Enter finishes; click the first point to close. Shift: 15° steps. Backspace: remove the last point. |
| Rectangle | R | Drag. Shift: square. Ctrl: from the centre. Corner radius is in the Object tab. |
| Ellipse / circle | E | Drag. Shift: circle. Ctrl: from the centre. |
| Regular polygon | P | Drag from the centre outwards. Number of sides in the toolbar. |
| Star | | Number of points in the toolbar, inner radius in the Object tab. |
| Text | T | Click where the text goes. See [Text, QR codes and serial numbers](./text). |
| Trim | Ctrl+K | Click a piece of a line to delete it up to the nearest crossings. |
| Measure | Alt+M | Drag to measure a distance and angle. |

## Moving and sizing

- **Handles:** the 8 squares resize (corners keep the proportions, Shift stretches freely); the round handle on top rotates (Shift: 15° steps).
- **Property bar:** choose a reference point in the 9-dot grid, then type X, Y, width and height. 🔒 keeps the aspect ratio.
- **Arrow keys** move the selection 1 mm, Shift+arrow 10 mm.
- **Snapping:** points snap to a 0.5 mm grid and, with **View → Snap to objects**, to other objects. Hold **Alt** to turn snapping off.
- **Lock** an object (right-click) to stop it from being moved or deleted by accident.

## View

| Action | How |
|---|---|
| Zoom at the cursor | Mouse wheel |
| Pan | Middle or right drag, or Space + drag |
| Whole bed | Ctrl+0 |
| Zoom to the selection (or everything) | F |
| Wireframe | **View → Wireframe**: outlines only, faster with big images |
| Preview path | Alt+Shift+P shows cut lines and travel moves on the canvas, with the estimated time in the toolbar |

## Projects

- **File → Save** (Ctrl+S) stores everything, images included, in a `.lzr` project file. **Recent projects** lists the last ten.
- The app saves a copy of your work every few seconds. If it closes unexpectedly, it offers to restore that copy the next time it opens.
- Every Open and Save dialog starts in the folder you used last for that kind of file.
- You can drag a `.lzr` project or a G-code file onto the window to open it.
