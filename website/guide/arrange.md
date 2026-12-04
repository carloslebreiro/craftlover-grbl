# Arranging and editing shapes

## Align and position

- **Align** (property bar or **Arrange → Align**): with several objects selected, they line up with each other. With one object selected, it moves to that edge or the centre of the bed.
- **Arrange → Distribute** spreads three or more objects evenly.
- **Arrange → Center on the bed**, and **Move selection to** a corner, an edge or the **laser head position**.
- **Arrange → Move laser to selection** moves the head (laser off) to the centre of the selection.

## Group, combine, cut out

| Command | What it does |
|---|---|
| Group (Ctrl+G) | Objects of the group are selected and moved together; each keeps its own layer, so an engraving and the outline cut around it can be one group. Double-click the group to pick one object inside it. |
| Ungroup (Ctrl+U) | Dissolves the group. An object that is not in a group is split into its separate shapes. |
| Combine into one shape | Merges the selected objects into one object per layer. |
| Union (weld) | Merge overlapping shapes into one outline. |
| Subtract | Cut the other shapes out of the first one you selected. |
| Intersect | Keep only the area all selected shapes share. |
| Round corners (fillet)… | Give every sharp corner an arc of the radius you choose. |
| Offset shapes (Alt+O) | Grow or shrink closed shapes, or draw an outline around open lines. Choose outward, inward or both, and round, sharp or bevelled corners. |
| Mask image with shape | Engrave only the part of a picture inside a shape (for example a circle or a heart). |

## Many copies

### Grid copies

For identical parts cut in one job: select the object and fill in **Grid copies** in the Object tab (columns, rows and the gaps). The copies are not separate objects; change the original and they all follow.

### Grid array and circular array

**Arrange → Grid array** and **Circular array** make real copies that can each be edited. A circular array places copies around a centre point, turned or not.

### Nest by outline

**Arrange → Nest by outline…** packs the selected parts as tightly as their real outlines allow, to save material.

- **Area**: the whole bed, or a rectangle you drew and selected together with the parts.
- **Gap between parts** and **gap to the edge**: leave at least the beam width.
- **Rotation**: turning parts saves material. Use *No rotation* or 180° to keep the wood grain in one direction.
- **Search time**: longer searches find tighter layouts. Click **Stop and keep** at any time to use the best layout so far.
- **Fill the area with copies** keeps adding copies until nothing more fits.
- **Keep clear of the other objects** places the parts around what is already on the bed.

Engraving that lies inside a part moves and turns with it. Ctrl+Z undoes the whole nest.

## Edit nodes

Press **N** (or double-click a shape) to edit its points: drag a node to move it, press Delete to remove it, double-click a line to add one.

## Tool layers

The palette colours **T1** and **T2** are tool layers. Shapes on them are drawn and editable but never sent to the laser: use them for guides, the outline of your material, or a jig.
