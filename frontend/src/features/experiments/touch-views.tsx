/**
 * The drawings of the finger in the field: `PanelView`, `ProfileChart`, `SideView`.
 *
 * Apart from `touch-page.tsx` from the first line (the size limits): the page holds the state
 * and the play, `touch-sections.tsx` the text below it. Every reading and place drawn is the
 * port's (`simulate/touch.ts`); only the side view's field lines are schematic, and its
 * caption says so.
 */

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DROP_MM,
  FINGER_MM,
  HEIGHT_MM,
  OWN_MM,
  WIDTH_MM,
  reach,
  type Place,
  type Read,
  type Touch,
  type TouchFigures,
} from "./simulate/touch";
import { STAGE, VIEW_FRAME } from "./stage";

/** The glass from above: units per millimetre, the margin left and above for the wires' bars, the other. */
const PANEL = { mm: 8, lead: 50, rim: 14 } as const;
const PANEL_WIDTH = PANEL.lead + WIDTH_MM * PANEL.mm + PANEL.rim;
const PANEL_HEIGHT = PANEL.lead + HEIGHT_MM * PANEL.mm + PANEL.rim;
/** A full dot's radius and the reading it stands for, fF; a full bar's length and its reading. */
const DOT = { r: 15, ff: 230 } as const;
const BAR = { long: 40, ff: 800 } as const;
/** How far an arrow key moves a finger, and with Shift, mm. */
const KEY_MM = 0.5;
const KEY_FAR_MM = 5;
const TAKEN_HUE = 0;
const RISE_HUE = 1;
const FOUND_HUE = 3;

const atX = (mm: number) => PANEL.lead + mm * PANEL.mm;
const atY = (mm: number) => PANEL.lead + mm * PANEL.mm;

/** `place` kept where the model takes it: a mesh off the glass's edge, on a tenth of a millimetre. */
export function kept([x, y]: Place, pitch: number): Place {
  const [x0, x1, y0, y1] = reach(pitch);
  const tenth = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v * 10) / 10));
  return [tenth(x, x0, x1), tenth(y, y0, y1)];
}

/** The wires, and what every crossing or every wire has read. */
function Wires({ shown, read }: { shown: TouchFigures; read: Read }) {
  const hue = useChartHue();
  const long = (ff: number) => Math.min(BAR.long, (BAR.long * Math.max(0, ff)) / BAR.ff);
  const crossings = shown.crossings_ff.flatMap((row, j) => row.map((ff, i) => ({ ff, i, j })));
  return (
    <>
      <g stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5}>
        {shown.columns_mm.map((x) => (
          <line key={x} x1={atX(x)} x2={atX(x)} y1={PANEL.lead - 6} y2={atY(HEIGHT_MM)} />
        ))}
        {shown.rows_mm.map((y) => (
          <line key={y} x1={PANEL.lead - 6} x2={atX(WIDTH_MM)} y1={atY(y)} y2={atY(y)} />
        ))}
      </g>
      {read === "lines" ? (
        <g fill={hue(TAKEN_HUE)}>
          {shown.column_ff.map((ff, i) => (
            <rect
              key={shown.columns_mm[i]}
              x={atX(shown.columns_mm[i]) - 8}
              y={PANEL.lead - 6 - long(ff)}
              width={16}
              height={long(ff)}
              data-testid="bar"
            />
          ))}
          {shown.row_ff.map((ff, j) => (
            <rect
              key={shown.rows_mm[j]}
              x={PANEL.lead - 6 - long(ff)}
              y={atY(shown.rows_mm[j]) - 8}
              width={long(ff)}
              height={16}
              data-testid="bar"
            />
          ))}
        </g>
      ) : (
        crossings.map(({ ff, i, j }) => {
          const at = { cx: atX(shown.columns_mm[i]), cy: atY(shown.rows_mm[j]) };
          const r = Math.min(DOT.r, DOT.r * Math.sqrt(Math.abs(ff) / DOT.ff));
          return ff >= 0 ? (
            <circle key={`${i} ${j}`} {...at} r={r} fill={hue(TAKEN_HUE)} data-testid="taken" />
          ) : (
            <circle
              key={`${i} ${j}`}
              {...at}
              r={r}
              fill="none"
              stroke={hue(RISE_HUE)}
              strokeWidth={2}
              data-testid="risen"
            />
          );
        })
      )}
    </>
  );
}

/** A place found: a ring with a cross; dashed where no finger lies. */
function Found({ touch, fingers }: { touch: Touch; fingers: readonly Place[] }) {
  const hue = useChartHue();
  const own = fingers.some(([x, y]) => Math.hypot(touch.x_mm - x, touch.y_mm - y) <= OWN_MM);
  const [x, y] = [atX(touch.x_mm), atY(touch.y_mm)];
  return (
    <g stroke={hue(FOUND_HUE)} strokeWidth={3} fill="none" pointerEvents="none" data-testid={own ? "found" : "ghost"}>
      <circle cx={x} cy={y} r={19} strokeDasharray={own ? undefined : "6 5"} />
      <path d={`M${x - 26} ${y}H${x + 26}M${x} ${y - 26}V${y + 26}`} strokeWidth={1.5} />
    </g>
  );
}

/** Something on the glass that a hand can drag, and the arrow keys move. */
interface Thing {
  key: string;
  label: string;
  /** Written beside it. */
  short: string;
  place: Place;
  across_mm: number;
  onMove: (place: Place) => void;
}

/** One finger's or the drop's outline, the handle that is dragged. */
function Handle({
  thing,
  gloved,
  movable,
  onGrab,
}: {
  thing: Thing;
  gloved: boolean;
  movable: boolean;
  onGrab: () => void;
}) {
  const locale = useLocale();
  const { place, across_mm: across } = thing;
  const [x, y] = [atX(place[0]), atY(place[1])];
  const r = (across / 2) * PANEL.mm;
  const n = (v: number) => formatNumber(v, 1, locale);
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? KEY_FAR_MM : KEY_MM;
    const dx = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
    const dy = e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    thing.onMove([place[0] + dx, place[1] + dy]);
  };
  const grab = (e: PointerEvent<SVGGElement>) => {
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
    onGrab();
  };
  return (
    <g
      role={movable ? "slider" : undefined}
      tabIndex={movable ? 0 : undefined}
      aria-label={movable ? thing.label : undefined}
      aria-valuenow={movable ? place[0] : undefined}
      aria-valuemin={movable ? 0 : undefined}
      aria-valuemax={movable ? WIDTH_MM : undefined}
      aria-valuetext={movable ? `${n(place[0])} mm, ${n(place[1])} mm` : undefined}
      className={movable ? "cursor-grab" : undefined}
      ref={movable ? holdTouch : undefined}
      onKeyDown={movable ? keys : undefined}
      onPointerDown={movable ? grab : undefined}
    >
      <circle cx={x} cy={y} r={Math.max(r, 24)} fill="transparent" />
      {gloved && (
        <circle cx={x} cy={y} r={r + 7} fill="none" stroke="currentColor" strokeWidth={5} strokeOpacity={0.4} />
      )}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text
        x={x}
        y={y - r - (gloved ? 15 : 7)}
        fontSize={17}
        textAnchor="middle"
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={5}
        paintOrder="stroke"
      >
        {thing.short}
      </text>
    </g>
  );
}

/** The glass from above: the wires, what each crossing or wire reads, the fingers, the drop and
 *  the places found. A finger is dragged, moved by the arrow keys, or the glass is tapped. */
export function PanelView({
  shown,
  read,
  pitch,
  gloved,
  fingers,
  drop,
  onFinger,
  onDrop,
}: {
  shown: TouchFigures;
  read: Read;
  pitch: number;
  gloved: boolean;
  fingers: readonly Place[];
  drop: Place | null;
  onFinger?: (which: number, place: Place) => void;
  onDrop?: (place: Place) => void;
}) {
  const { t } = useTranslation();
  const holding = useRef<string | null>(null);
  const dragged = useRef(false);
  const [held, setHeld] = useState(false);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.touch.scene.${key}`, o);
  const things: Thing[] = fingers.map((place, k) => ({
    key: `finger ${k}`,
    label: p("finger", { n: String(k + 1) }),
    short: String(k + 1),
    place,
    across_mm: FINGER_MM,
    onMove: (to) => onFinger?.(k, kept(to, pitch)),
  }));
  if (drop)
    things.push({
      key: "drop",
      label: p("drop"),
      short: p("drop"),
      place: drop,
      across_mm: DROP_MM,
      onMove: (to) => onDrop?.(kept(to, pitch)),
    });
  const movable = onFinger !== undefined;
  const pointed = (svg: SVGSVGElement, clientX: number, clientY: number): Place | null => {
    const at = svgPoint(svg, clientX, clientY);
    return at && [(at[0] - PANEL.lead) / PANEL.mm, (at[1] - PANEL.lead) / PANEL.mm];
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const thing = things.find(({ key }) => key === holding.current);
    const at = thing && pointed(e.currentTarget, e.clientX, e.clientY);
    if (!thing || !at) return;
    dragged.current = true;
    thing.onMove(at);
  };
  const release = () => {
    holding.current = null;
    setHeld(false);
  };
  /** A tap on the glass brings the nearest thing there; a drag's own click does not count. */
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const at = pointed(e.currentTarget, e.clientX, e.clientY);
    if (dragged.current || !at) {
      dragged.current = false;
      return;
    }
    const away = ({ place }: Thing) => Math.hypot(place[0] - at[0], place[1] - at[1]);
    [...things].sort((a, b) => away(a) - away(b))[0]?.onMove(at);
  };
  return (
    <svg
      viewBox={`0 0 ${PANEL_WIDTH} ${PANEL_HEIGHT}`}
      role={movable ? "group" : "img"}
      aria-label={t("experiments.touch.view_panel")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${held ? "cursor-grabbing" : ""}`}
      onPointerMove={movable ? move : undefined}
      onPointerUp={movable ? release : undefined}
      onPointerCancel={movable ? release : undefined}
      onClick={movable ? tap : undefined}
    >
      <rect
        x={PANEL.lead}
        y={PANEL.lead}
        width={WIDTH_MM * PANEL.mm}
        height={HEIGHT_MM * PANEL.mm}
        rx={14}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeWidth={2}
      />
      <Wires shown={shown} read={read} />
      {things.map((thing) => (
        <Handle
          key={thing.key}
          thing={thing}
          gloved={gloved && thing.key !== "drop"}
          movable={movable}
          onGrab={() => {
            holding.current = thing.key;
            dragged.current = false;
            setHeld(true);
          }}
        />
      ))}
      {shown.touches.map((touch) => (
        <Found key={`${touch.x_mm} ${touch.y_mm}`} touch={touch} fingers={fingers} />
      ))}
    </svg>
  );
}

const CHART = { width: 480, height: 210, left: 52, right: 12, top: 14, foot: 172 } as const;

/** A round step that puts three to six marks up to `top`. */
function stepFor(top: number): number {
  return [50, 100, 200, 500, 1000].find((s) => top / s <= 6) ?? 1000;
}

/** The readings along the row nearest finger 1 (or of every column): bars, the finger's true
 *  middle dashed, the reckoned place whole. */
export function ProfileChart({ shown, read, finger }: { shown: TouchFigures; read: Read; finger: Place }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [fx, fy] = finger;
  const row = shown.rows_mm.reduce(
    (best, y, j) => (Math.abs(y - fy) < Math.abs(shown.rows_mm[best] - fy) ? j : best),
    0,
  );
  const values = read === "lines" ? shown.column_ff : shown.crossings_ff[row];
  const top = Math.max(read === "lines" ? 900 : 270, 1.12 * Math.max(...values));
  const low = Math.min(0, 1.2 * Math.min(...values));
  const step = stepFor(top);
  const x = (mm: number) => CHART.left + (mm / WIDTH_MM) * (CHART.width - CHART.left - CHART.right);
  const y = (ff: number) => CHART.foot - ((ff - low) / (top - low)) * (CHART.foot - CHART.top);
  const near = shown.touches.filter(({ x_mm, y_mm }) => Math.hypot(x_mm - fx, y_mm - fy) <= OWN_MM);
  const marks = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.touch.view_profile")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {marks.map((ff) => (
        <g key={ff}>
          <line
            x1={CHART.left}
            x2={CHART.width - CHART.right}
            y1={y(ff)}
            y2={y(ff)}
            stroke="currentColor"
            strokeOpacity={ff === 0 ? 0.7 : 0.15}
          />
          <text x={CHART.left - 6} y={y(ff) + 4} fontSize={12} textAnchor="end" fill="currentColor">
            {n(ff)}
          </text>
        </g>
      ))}
      <text x={8} y={CHART.height - 9} fontSize={12} fill="currentColor">
        fF
      </text>
      {[0, 20, 40, 60].map((mm) => (
        <text
          key={mm}
          x={x(mm)}
          y={CHART.height - 9}
          fontSize={12}
          textAnchor={mm === WIDTH_MM ? "end" : "middle"}
          fill="currentColor"
        >
          {mm === WIDTH_MM ? `${n(mm)} mm` : n(mm)}
        </text>
      ))}
      {values.map((ff, i) => (
        <rect
          key={shown.columns_mm[i]}
          x={x(shown.columns_mm[i]) - 9}
          y={Math.min(y(0), y(ff))}
          width={18}
          height={Math.abs(y(ff) - y(0))}
          fill={hue(ff >= 0 ? TAKEN_HUE : RISE_HUE)}
        />
      ))}
      <line
        x1={x(fx)}
        x2={x(fx)}
        y1={CHART.top}
        y2={CHART.foot}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {near.slice(0, 1).map((touch) => (
        <line
          key="found"
          x1={x(touch.x_mm)}
          x2={x(touch.x_mm)}
          y1={CHART.top}
          y2={CHART.foot}
          stroke={hue(FOUND_HUE)}
          strokeWidth={2.5}
          data-testid="reckoned"
        />
      ))}
    </svg>
  );
}

/** The side view: three panels, thirteen field lines each, the last of them caught by the finger. */
const SIDE_VIEW = { width: 570, height: 214, panel: 190, wires: 178, glass: 92, glove: 24, lines: 13 } as const;

function Panel({ at, title, caught, gloved }: { at: number; title: string; caught: number; gloved: boolean }) {
  const hue = useChartHue();
  const { panel, wires, glass, glove, lines } = SIDE_VIEW;
  const middle = panel / 2;
  const tip = gloved ? glass - glove : glass;
  const finger = `M${middle - 42} 28V${tip - 26}Q${middle - 42} ${tip} ${middle - 16} ${tip}H${middle + 16}Q${middle + 42} ${tip} ${middle + 42} ${tip - 26}V28`;
  return (
    <g transform={`translate(${at} 0)`}>
      <text x={middle} y={18} fontSize={15} textAnchor="middle" fill="currentColor">
        {title}
      </text>
      <rect x={8} y={glass} width={panel - 16} height={wires - glass} fill="currentColor" fillOpacity={0.1} />
      {gloved && <rect x={middle - 50} y={tip} width={100} height={glove} fill="currentColor" fillOpacity={0.35} />}
      {caught > 0 && <path d={finger} fill="currentColor" fillOpacity={0.18} stroke="currentColor" strokeWidth={1.5} />}
      {Array.from({ length: lines }, (_, k) => {
        const [from, to] = [middle - 6 - 5.5 * k, middle + 6 + 5.5 * k];
        const taken = k >= lines - caught;
        const end = middle + (k - lines + (caught + 1) / 2) * 12;
        const high = wires - 12 - 9 * k;
        return (
          <path
            key={k}
            d={
              taken
                ? `M${from} ${wires}C${from} ${glass + 30} ${end} ${glass + 40} ${end} ${tip}`
                : `M${from} ${wires}C${from} ${high} ${to} ${high} ${to} ${wires}`
            }
            fill="none"
            stroke={hue(taken ? FOUND_HUE : TAKEN_HUE)}
            strokeWidth={taken ? 2.5 : 1.5}
            data-testid={taken ? "caught" : undefined}
          />
        );
      })}
      <rect x={middle - 76} y={wires} width={72} height={7} fill="currentColor" />
      <rect x={middle + 4} y={wires} width={72} height={7} fill="currentColor" />
    </g>
  );
}

/** A crossing from the side: free, under a bare finger, under a gloved one. */
export function SideView({ bare, gloved }: { bare: number; gloved: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.touch.trick.${key}`);
  const caught = (share: number) => Math.round(SIDE_VIEW.lines * share);
  const { panel } = SIDE_VIEW;
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="img"
      aria-label={t("experiments.touch.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Panel at={0} title={p("free")} caught={0} gloved={false} />
      <Panel at={panel} title={p("bare")} caught={caught(bare)} gloved={false} />
      <Panel at={2 * panel} title={p("gloved")} caught={caught(gloved)} gloved />
      {[0, panel, 2 * panel].map((at) => (
        <g key={at} fontSize={12} textAnchor="middle" fill="currentColor">
          <text x={at + panel / 2 - 40} y={203}>
            {p("column")}
          </text>
          <text x={at + panel / 2 + 40} y={203}>
            {p("row")}
          </text>
        </g>
      ))}
    </svg>
  );
}
