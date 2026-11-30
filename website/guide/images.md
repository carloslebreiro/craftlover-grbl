# Image engraving

Import a photo or picture (PNG, JPG, BMP, GIF, WEBP) and put it on a layer in **Image** mode (the default *Image engrave* layer). Then double-click the layer: the cut settings show a live preview of what the laser will engrave.

![Image engraving settings with preview](/img/guide/image-engrave-en.webp)

## The preview

- Black is burnt, white is not. Every slider change updates the preview.
- **Original** shows the picture before processing.
- **Actual dots** shows one engraved dot per screen pixel, so you see the real texture.
- On wood the result looks darker than the preview, because every dot spreads a little. Keep faces fairly light in the preview.

## Image modes

| Mode | Good for |
|---|---|
| Jarvis (smooth) | Photos and portraits; soft, even tones. A good first choice on wood. |
| Stucki (sharp) | Photos with fine detail. |
| Floyd–Steinberg (dots) | Photos; slightly coarser grain. |
| Atkinson (high contrast) | Pictures with strong contrast; light areas stay clean. |
| Burkes, Sierra, Sierra Lite | Other error-diffusion variants: try them when the others look too busy or too flat. |
| Ordered (pattern) | A regular dot pattern. |
| Halftone (round dots), Newsprint (line screen) | A printed look. Set the screen cell size and angle. |
| Sketch (edges only) | Engraves only the outlines of the picture, like a drawing. |
| Black & white (threshold) | Logos and line art: each dot is either burnt or not. |
| Grayscale (variable power) | Power follows the darkness. Works on materials that darken evenly; set a **Min power**. |

## Adjusting the picture

| Setting | Effect |
|---|---|
| White background from | Grey levels this light or lighter count as pure white and are never engraved. Stops stray dots on off-white backgrounds. Lower it if a light grey background still gets dots; 255 turns it off. |
| Negative | Engrave the light parts instead of the dark ones (slate, black anodised aluminium). |
| Brightness, Contrast | As in a photo editor. |
| Gamma | Above 1 lightens the mid-tones, below 1 darkens them. Wood usually needs 1.2–1.6. |
| Reset image settings | Back to neutral. |

## Line interval and speed

- **Line interval** sets the resolution: 0.1 mm (254 DPI) suits most diode lasers. Going finer than the spot size only burns darker, not sharper.
- Image engraving runs at constant speed with many power changes. Around **3000 mm/min** is a safe start; if the machine stutters, slow down or use a larger interval.
- A white margin around imported pictures is trimmed automatically, so the laser does not travel over empty space.

## Starting point on plywood (10 W diode)

Jarvis · 0.1 mm interval · 3000 mm/min · 25 % power · gamma 1.4 · contrast +20. Run a small test patch first: woods differ a lot.

**File → Save processed image…** saves the dithered picture, for example to check it at full size.
