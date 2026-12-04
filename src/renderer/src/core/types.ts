import type { OptimizeOptions } from './optimize';
import type { RotarySettings } from './laserTools';
/** All coordinates are in mm. Y points up (origin at the machine's front-left corner, like GRBL). */
export interface Pt {
  x: number;
  y: number;
}

/** A polyline; it is closed when the last point equals the first. */
export type Polyline = Pt[];

export type LayerMode = 'line' | 'fill' | 'image';
export type DitherMode = 'threshold' | 'floyd' | 'grayscale' | 'atkinson' | 'jarvis' | 'stucki' | 'burkes' | 'sierra' | 'sierraLite' | 'ordered' | 'halftone' | 'newsprint' | 'sketch';

export interface Layer {
  id: string;
  name: string;
  color: string;
  /** line = cut/score along paths; fill = engrave the inside of vectors; image = engrave a picture */
  mode: LayerMode;
  /** Speed (mm/min) */
  speed: number;
  /** Maximum power (% of S max) */
  power: number;
  /** Minimum power for grayscale images (%) */
  minPower: number;
  passes: number;
  /** Scan line interval when engraving (mm) */
  lineInterval: number;
  dither: DitherMode;
  /** Black/white threshold 0..255 for threshold mode */
  threshold: number;
  /** Overscan past each scan line so the speed is steady (mm) */
  overscan: number;
  bidirectional: boolean;
  /** Skip this layer when running/exporting ("Output") */
  enabled: boolean;
  /** Not drawn in the workspace and not selectable ("Show" off); still runs when enabled */
  hidden?: boolean;
  /** Air assist on while this layer runs (M8/M9; only when the machine has it) */
  air?: boolean;
  /** Beam width to compensate on closed cut paths (mm); 0 = off. Line mode only */
  kerf?: number;
  /** Fill mode: trace the outlines once more after engraving, for crisp edges */
  outline?: boolean;
  /** Scan offset (mm) forced for this layer instead of the machine table (scan-offset test cells) */
  scanOffset?: number;
  /** Tool layer (T1/T2): drawn and editable, never sent to the machine */
  toolLayer?: boolean;
  /** Line mode: holding tabs (uncut gaps) per closed shape, and their width (mm) */
  tabCount?: number;
  tabWidth?: number;
  /** Line mode: perforation — burn `perfOn` mm, skip `perfOff` mm along the path (off when not set) */
  perforate?: boolean;
  perfOn?: number;
  perfOff?: number;
  /** Line mode, closed paths: lead-in length from the scrap side, and overcut past the start (mm) */
  leadIn?: number;
  overcut?: number;
  /** Fill mode: scan angle (degrees, 0 = along X) */
  scanAngle?: number;
  /** Fill mode: a second pass at 90° to the first */
  crossHatch?: boolean;
  /** Fill mode, scan angle 0: split hollow and thin shapes into parts scanned along X or Y,
   *  whichever is faster (default on; false = always along X) */
  smartScan?: boolean;
  /** Image mode: engrave the light parts instead of the dark ones */
  negative?: boolean;
  /** Image mode adjustments: brightness and contrast −100..100, gamma 0.2..5 (1 = unchanged) */
  brightness?: number;
  contrast?: number;
  gamma?: number;
  /** Image mode: gray levels from this value up (0..255) count as pure white and are never
   *  burnt — stops dithering from sprinkling dots over an off-white background. Default 245; 255 = off */
  whiteCut?: number;
  /** Image mode, halftone / newsprint: screen cell size (mm) and angle (degrees) */
  halftoneCell?: number;
  halftoneAngle?: number;
  /** Fill mode: scan every object of the layer together, line by line across all of them
   *  (fewer, longer scan lines) instead of one object after the other */
  fillAll?: boolean;
  /** More operations on the same objects, run after the layer itself (e.g. fill, then cut the outline) */
  subs?: SubLayer[];
  /** Constant power (M3) instead of dynamic power (M4) while this layer runs */
  constantPower?: boolean;
  /** Fill / image: cross long blank stretches inside a scan line with G0 (faster for sparse designs) */
  fastWhitespace?: boolean;
}

/** An extra operation of a layer on the same objects, with its own mode, speed and power. */
export interface SubLayer {
  id: string;
  mode: 'line' | 'fill';
  speed: number;
  power: number;
  passes: number;
  enabled: boolean;
  /** Fill: scan line interval (mm); line: kerf is not applied */
  lineInterval?: number;
  /** Fill: scan angle (degrees) */
  scanAngle?: number;
}

export interface Bitmap {
  width: number;
  height: number;
  /** Gray level 0 (black) .. 255 (white); row 0 is the TOP row of the image */
  gray: Uint8Array;
  /** Preview image drawn on the canvas */
  url: string;
}

export interface Copies {
  cols: number;
  rows: number;
  /** Gap between copies (mm) */
  gapX: number;
  gapY: number;
}

/** Parameters of a drawn shape, kept so it stays editable (corner radius, sides). */
export interface ShapeSpec {
  type: 'rect' | 'ellipse' | 'polygon' | 'star' | 'line';
  /** Rectangle corner radius (mm) */
  radius?: number;
  /** Number of sides of a regular polygon */
  sides?: number;
  /** Star: inner radius as a fraction of the outer one */
  inner?: number;
}

/** How a text object was made, kept so it can be edited again (text, font, size). */
export interface TextSource {
  text: string;
  /** Font file path */
  font: string;
  /** Font size (mm) */
  size: number;
  align: 'left' | 'center' | 'right';
  /** Overlapping letters merged into one outline */
  weld?: boolean;
}

export interface Item {
  id: string;
  name: string;
  kind: 'vector' | 'bitmap';
  shape?: ShapeSpec;
  /** Present on text objects that can still be re-edited (dropped once rotated/mirrored/edited as paths) */
  text?: TextSource;
  /** Vector paths in source coordinates (mm), scaled to w×h when placed */
  paths?: Polyline[];
  bitmap?: Bitmap;
  /** Original size at import (mm) — used to compute the scale factor */
  srcW: number;
  srcH: number;
  /** Current bottom-left position and size (mm) */
  x: number;
  y: number;
  w: number;
  h: number;
  layerId: string;
  copies: Copies;
  /** Per-object settings that replace the layer's (used by material-test cells) */
  override?: LayerOverride;
  /** Group: objects with the same id are selected, moved and transformed together; each
   *  keeps its own layer (e.g. an engraving and the outline cut around it) */
  groupId?: string;
  /** Locked: can be selected, but not moved, resized, rotated or deleted */
  locked?: boolean;
  /** Cut order inside its layer: lower numbers run first (default 0) */
  priority?: number;
  /** Power scale for this object, % of the layer power (default 100) */
  powerScale?: number;
  /** Image mask: only the part inside these closed paths is engraved. Coordinates are fractions
   *  of the object's box (0..1, y up), so the mask follows when the image is moved or resized.
   *  A new id is given whenever the mask changes (the raster cache keys on it). */
  mask?: { id: string; paths: Polyline[] };
}

export interface LayerOverride {
  /** Line interval (mm) for this object (line-interval test cells) */
  lineInterval?: number;
  speed?: number;
  power?: number;
  passes?: number;
  scanOffset?: number;
}

export interface MachineProfile {
  /** Unique id in the saved machine list */
  id?: string;
  /** Machine name, e.g. "Sculpfun S30" — used to filter the material library */
  name: string;
  /** Laser head / module, e.g. "10W diode" */
  laser: string;
  bedW: number;
  bedH: number;
  /** GRBL's $30 value */
  sMax: number;
  baud: number;
  /** Framing speed (mm/min) */
  frameSpeed: number;
  /** Framing power (%) — low so the material is not marked */
  framePower: number;
  /** Travel (G0) speed used for time estimates */
  travelSpeed: number;
  /** The controller switches an air-assist pump with M8/M9 (coolant); off by default */
  airAssist?: boolean;
  /** Frame with a visible low-power beam (framePower) instead of the laser off */
  frameBeam?: boolean;
  /** Power of the positioning beam ("Fire"), % of S max */
  firePower?: number;
  /** Fire switches itself off after this many seconds (FIRE_MAX_RANGE) */
  fireMaxS?: number;
  /**
   * Bidirectional engraving: measured scan offset per speed (mm). Each scan line is shifted back
   * by this much in its own direction, so lines going left and right line up again.
   */
  scanOffsets?: { speed: number; offset: number }[];
  /** G-code sent at the start of every job (before the app's own setup lines) */
  startGcode?: string;
  /** G-code sent at the end of every job (after the return move) */
  endGcode?: string;
  /** Things to check before a job starts; every item must be ticked (empty = no checklist) */
  checklist?: string[];
  /** Rotary attachment on the Y axis (cups, bottles) */
  rotary?: RotarySettings;
  /** Send $H (homing) right after connecting */
  homeOnConnect?: boolean;
}

/** absolute: design coordinates = work coordinates; current: anchored at the head; user: anchored at a saved point */
export type OriginMode = 'absolute' | 'current' | 'user';
/** Where the head goes when the job ends: back to where it started, to X0 Y0, or it stays */
export type FinishPos = 'start' | 'zero' | 'stay';
/** The 9 anchor points of the job area, e.g. 'bl' = bottom-left, 'c' = center */
export type Anchor = 'tl' | 't' | 'tr' | 'l' | 'c' | 'r' | 'bl' | 'b' | 'br';

export interface JobOptions {
  originMode: OriginMode;
  anchor: Anchor;
  /** Current work position of the laser head (used when originMode = 'current') */
  currentPos: Pt;
  /** Saved user origin (work coordinates), used when originMode = 'user' */
  userOrigin?: Pt;
  /** Where the head goes after the job (default: back to the start) */
  finish?: FinishPos;
  /** Cut path optimisation (line work and outlines); defaults to DEFAULT_OPTIMIZE */
  optimize?: OptimizeOptions;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** One saved set of cut settings in the material library. */
export interface MaterialPreset {
  id: string;
  machine: string;
  laser: string;
  /** e.g. "Plywood", "Leather", "Acrylic" */
  material: string;
  /** Material thickness (mm) */
  thickness: number;
  /** What the settings are for, e.g. "Cut", "Engrave", "Score" */
  operation: string;
  mode: LayerMode;
  speed: number;
  power: number;
  minPower: number;
  passes: number;
  lineInterval: number;
  dither: DitherMode;
  threshold: number;
  overscan: number;
  bidirectional: boolean;
  air?: boolean;
  kerf?: number;
  outline?: boolean;
  tabCount?: number;
  tabWidth?: number;
  perforate?: boolean;
  perfOn?: number;
  perfOff?: number;
  leadIn?: number;
  overcut?: number;
  scanAngle?: number;
  crossHatch?: boolean;
  negative?: boolean;
  brightness?: number;
  contrast?: number;
  gamma?: number;
  halftoneCell?: number;
  halftoneAngle?: number;
  whiteCut?: number;
  fillAll?: boolean;
  constantPower?: boolean;
  fastWhitespace?: boolean;
  notes: string;
}
