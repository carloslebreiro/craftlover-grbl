# Rotary and special tools

## Rotary (cups, bottles, tumblers)

A rotary attachment is plugged in instead of the Y motor. The app wraps the design around the object by scaling the Y moves. Set it up in **Laser → Machine settings… → Rotary**:

1. Tick **Rotary on** and choose the type: **Roller** (the object rests on rollers) or **Chuck** (the object is held at one end).
2. Enter the **roller diameter** (roller type) or the **object diameter** (chuck type).
3. **Y travel per rotation**: how far GRBL moves Y (in mm) to turn the roller or chuck exactly once. Put a mark on a test object, click **Test one turn** (laser off) and adjust the value until the object turns exactly once.

While the rotary is on, a **Rotary** badge shows in the toolbar. Turn it off again for flat work.

::: tip
Frame before every rotary job and check that the head does not hit the handle of a mug.
:::

## Find centre (3 points)

For round objects: **Laser → Find centre (3 points)…**. Move the laser (with the positioning beam) to three points on the edge of the object and click **Laser position** for each. The app works out the centre and diameter. Then **Move laser to centre** or **Use as job origin**.

## Print & Cut (2 marks)

For a printed sheet that needs cutting out, with two registration marks (for example small crosses):

1. In the design, select the two mark objects and open **Laser → Print & Cut (2 marks)…**
2. For each mark, move the laser exactly onto the printed mark and click **Record**.
3. The app shows how much the print is turned, shifted and scaled. **Apply** moves the design onto the print.

If the marks are more than 1 % further apart or closer than in the design, check that the printer printed at 100 %.

## Move to a click and saved positions

**Laser → Move laser to a click** (Alt+L): click on the bed and the head moves there with the laser off. In the **Move** tab you can save positions (the head position, or typed X/Y) and go back to them, for example the corner of a jig.
