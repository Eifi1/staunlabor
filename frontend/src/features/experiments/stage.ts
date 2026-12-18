/**
 * How big an exhibit's drawing may get: never so tall that the controls under
 * it leave the screen.
 *
 * Every drawing here is an SVG as wide as its column and as tall as its
 * proportions make it, and on a phone or a laptop that is right. On a wide
 * display it is wrong in a way that is easy to miss on a normal one: a square
 * as wide as a third of a 3000 px window is 1000 px tall, so the chair's three
 * views filled a 1160 px screen and its sliders sat below the fold: on a large
 * screen one saw less instead of more. The width is not the scarce thing on a
 * wide display; the height is, so the cap is a share of the viewport's
 * height, and a group of views side by side is capped as a group and centred,
 * so the views keep their gaps instead of drifting apart.
 *
 * `svh` rather than `vh` or `dvh`: on a phone `vh` is the height with the
 * browser's bar hidden, and a drawing sized by it is cut off whenever the bar
 * shows; `dvh` follows the bar as Chrome shows and hides it while one scrolls,
 * so every drawing sized by it grew and shrank with each scroll (Marcel,
 * 2026-12-17: "Mein Browser blendet die untere Zeile immer ein und aus, je
 * nach scroll Richtung. Das führt zu unschönem resizing"). `svh` is the height
 * with the bar shown, and stays put. The
 * classes are written out whole, one per layout, because Tailwind finds a class
 * only as a literal string; the share they all use is 60 % of the height, and
 * changing it means changing every one of them. No drawing writes the share
 * itself: a wide one takes `STAGE.wide` (`stage.test.ts` holds that).
 *
 * The other half of the same observation is that a wide display has width to
 * spare, so from `2xl` up the controls stand in a column beside the views
 * (`SIDE`), where they are read while the views move, instead of under them.
 *
 * What this does not do is shrink a drawing on a phone: there the column is
 * narrower than the cap and nothing changes.
 */
export const STAGE = {
  /** One square drawing with a column of controls beside it from `md` up:
   *  the square's cap plus the 18rem column and its 1rem gap. */
  withSide: "mx-auto w-full max-w-[calc(60svh_+_19rem)]",
  /** Two square drawings side by side, 1rem apart. */
  two: "mx-auto w-full max-w-[calc(120svh_+_1rem)]",
  /** Three square drawings side by side, 1rem apart. */
  three: "mx-auto w-full max-w-[calc(180svh_+_2rem)]",
  /** Views and a column of controls beside them from `2xl` up, capped as one
   *  group, so the column stands next to the views rather than across a gap
   *  at the far edge: the views' own cap, the 18rem column and its 1rem gap. */
  twoWithSide: "mx-auto w-full max-w-[calc(120svh_+_20rem)]",
  threeWithSide: "mx-auto w-full max-w-[calc(180svh_+_21rem)]",
  /** A drawing wider than tall: it keeps the column's width and its height
   *  stops at the cap, the picture centred in it (`xMidYMid meet`, the SVG
   *  default), so a framed one keeps its frame across the column. */
  wide: "max-h-[60svh]",
} as const;

/**
 * The frame every drawing stands in: as wide as its column, rounded, on the
 * second surface, its ink the muted text colour (`currentColor` in the SVG).
 * One string, so a change to how a drawing is framed is made once; a drawing
 * adds its shape (`aspect-square`, `STAGE.wide`) and its cursor beside it.
 */
export const VIEW_FRAME = "w-full rounded-lg border border-subtle bg-surface-2 text-muted";

/**
 * On a phone the first view stays in sight while the reader works the controls
 * under it (Marcel, 2026-12-04: "Auf mobile sieht man die Abbildung nicht
 * gleichzeitig mit der Bedienung der Slider"): the views' first drawing, or
 * the first in their first figure, sticks under the header, at most 40 % of
 * the screen's height, until "Try it" ends. A sticky box cannot leave its
 * parent, and the controls that change the exhibit stand in a card of their
 * own after the one with the drawing; so on a phone the cards of "Try it", the
 * grid and the views lay their boxes flat (`display: contents`) and the part
 * itself is the column they stand in. `side-grid`, `side-views`, `widget-card`
 * and `try-it` name them for that rule (`app.css`), which only a phone's width
 * reads.
 *
 * The views and their controls from `2xl` up: views on the left, an 18rem
 * column on the right, and the order in the markup kept for the narrower
 * widths, where the controls follow the views. `top` is what stands above the
 * views below `2xl` (a choice of who drives) and heads the column beside them;
 * on a phone it follows the first view and its caption, with the card's
 * buttons kept under the view (`phone-stage.ts`).
 *
 * `cap` is for views that carry a width of their own (`mx-auto w-full
 * max-w-xl` and the like): the grid, capped at that width plus the column and
 * its gap, and centred, from `2xl` up. Without it the views stood centred in
 * all the width the column left them, and the column at the far edge: at
 * 1920 px the sliders stood some 500 px from the drawing they move. One entry
 * per width a page's views use, the rem of Tailwind's `max-w-*` written out,
 * since Tailwind finds a class only as a literal string; `stage.test.ts`
 * holds every page's cap to its views' width.
 */
export const SIDE = {
  grid: "side-grid grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1fr)_18rem] 2xl:grid-rows-[auto_1fr] 2xl:items-start",
  top: "side-top 2xl:col-start-2 2xl:row-start-1",
  views: "side-views space-y-4 2xl:col-start-1 2xl:row-span-2 2xl:row-start-1",
  column: "space-y-4 2xl:col-start-2 2xl:row-start-2",
  /** Beside `grid` in a card whose views are its own, in a part with more
   *  such cards (/contact, /sky): on a phone the part keeps every card's
   *  frame, and the view sticks only within its card (`app.css`). */
  own: "own-view",
  cap: {
    xs: "2xl:mx-auto 2xl:max-w-[calc(20rem_+_19rem)]",
    sm: "2xl:mx-auto 2xl:max-w-[calc(24rem_+_19rem)]",
    md: "2xl:mx-auto 2xl:max-w-[calc(28rem_+_19rem)]",
    xl: "2xl:mx-auto 2xl:max-w-[calc(36rem_+_19rem)]",
    "2xl": "2xl:mx-auto 2xl:max-w-[calc(42rem_+_19rem)]",
    "3xl": "2xl:mx-auto 2xl:max-w-[calc(48rem_+_19rem)]",
  },
} as const;
