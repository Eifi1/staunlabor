import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown } from "lucide-react";
import { Button, LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/plates";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { PlatesBuild, PlatesComputed, PlatesModel, PlatesTrick } from "./plates-sections";
import { COPPER_HUE, KINDS, type Kind, LanesView, NORTH_HUE, SOUTH_HUE } from "./plates-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { fallTimeS, motion, stream, type MagnetColumn, type Plate } from "./simulate/plates";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { settingNumber, useTakeCheckRequest } from "./check-setting";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";

/** Real time, and a quarter of it for the plastic plate, which is gone in a blink. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The preview holds the plates at the top for a moment, lets them go and,
 *  when the slowest is down, holds them there a moment too. */
const PREVIEW_HOLD_S = 1;
const PREVIEW_DOWN_S = 1.5;

/** The close-up's canvas, in pixels: the plate drawn at 2000 px a metre in its middle. */
const CLOSE = { width: 300, height: 300, scale: 2000, cell: 4, terms: 12 } as const;
const ANTICLOCKWISE_HUE = 2;
const CLOCKWISE_HUE = 1;

function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/**
 * The falling plates (`experiments.plates`): copper, aluminium, slotted
 * aluminium and plastic dropped between magnets, their fall and their eddy
 * currents from the browser port (`simulate/plates.ts`, held to the engine by
 * `simulate.test.ts`). No route.
 */
export function PlatesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<{ column: MagnetColumn; plate: Plate } | null>(null);
  const data = defaults.data?.plates;
  const column = build?.column ?? data?.column ?? null;
  const plate = build?.plate ?? data?.plate ?? null;
  // A check case's "Set it up": the column and the plate; a new column builds
  // the race anew.
  useTakeCheckRequest("plates", column && plate ? { column, plate } : null, (s, { column, plate }) => {
    const material = typeof s.material === "string" ? (s.material as Plate["material"]) : plate.material;
    setBuild({
      column: {
        ...column,
        field_t: settingNumber(s, "field_t", column.field_t),
        pitch_m: settingNumber(s, "pitch_m", column.pitch_m),
      },
      plate: {
        ...plate,
        material,
        thickness_m: settingNumber(s, "thickness_m", plate.thickness_m),
        tooth_m: settingNumber(s, "tooth_m", plate.tooth_m),
      },
    });
  });
  return (
    <ExhibitFrame
      exhibit="plates"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.plates.at.build")}</p>
          <p>{t("experiments.plates.at.drop")}</p>
          <p>{t("experiments.plates.at.slots")}</p>
        </>
      }
      whatHappens={<PlatesModel />}
      computed={<PlatesComputed />}
      sweetSpot={
        column && data ? (
          <PlatesTrick column={column} plates={data.exhibit} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !column || !plate || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new column is a new start: the plates go back to the top. */}
          <PlatesPlay key={JSON.stringify(column)} column={column} plates={data.exhibit} />
          <PlatesBuild column={column} plate={plate} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The four let go, down, and back at the top, again and again. */
export function PlatesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.plates;
  return data ? <PlatesPlay column={data.column} plates={data.exhibit} preview paused={paused} /> : <PreviewPending />;
}

/** The current lines drawn up close: these shares of the strongest loop's stream function. */
const LOOP_LEVELS = [0.15, 0.45, 0.75];

/** Where a grid of values (`cols` × `rows` nodes, row by row) crosses `level`,
 *  by marching squares: line segments `[x0, y0, x1, y1]` in nodes. A square
 *  crossed four times (a saddle) is joined one way, which a drawing allows. */
function contour(values: number[], cols: number, rows: number, level: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  const at = (i: number, j: number) => values[j * cols + i] - level;
  for (let j = 0; j + 1 < rows; j++)
    for (let i = 0; i + 1 < cols; i++) {
      const a = at(i, j);
      const b = at(i + 1, j);
      const c = at(i + 1, j + 1);
      const d = at(i, j + 1);
      const points: [number, number][] = [];
      if (a > 0 !== b > 0) points.push([i + a / (a - b), j]);
      if (b > 0 !== c > 0) points.push([i + 1, j + b / (b - c)]);
      if (d > 0 !== c > 0) points.push([i + d / (d - c), j + 1]);
      if (a > 0 !== d > 0) points.push([i, j + a / (a - d)]);
      if (points.length >= 2) out.push([...points[0], ...points[1]]);
      if (points.length === 4) out.push([...points[2], ...points[3]]);
    }
  return out;
}

/** Where the close-up draws its plate, in the canvas's pixels. */
interface Place {
  plateW: number;
  plateH: number;
  left: number;
  top: number;
}

type Hue = (index: number) => string;

/** The field behind the plate, row by row: north one colour, south the other,
 *  as strong as it is. */
function drawField(ctx: CanvasRenderingContext2D, column: MagnetColumn, fallen: number, top: number, hue: Hue) {
  const { width, height, scale } = CLOSE;
  const k = (2 * Math.PI) / column.pitch_m;
  for (let row = 0; row < height; row += 2) {
    const field = Math.cos(k * (fallen + (row + 1 - top) / scale));
    ctx.fillStyle = rgba(hue(field >= 0 ? NORTH_HUE : SOUTH_HUE), 0.22 * Math.abs(field));
    ctx.fillRect(0, row, width, 2);
  }
}

/** The plate hides the field behind it: the card's colour first, then the metal's tint. */
function drawPlate(
  ctx: CanvasRenderingContext2D,
  plate: Plate,
  { plateW, plateH, left, top }: Place,
  style: CSSStyleDeclaration,
  ink: string,
  hue: Hue,
) {
  ctx.fillStyle = style.getPropertyValue("--bg-surface").trim() || "#ffffff";
  ctx.fillRect(left, top, plateW, plateH);
  ctx.fillStyle = plate.material === "copper" ? rgba(hue(COPPER_HUE), 0.3) : ink;
  if (plate.material !== "copper") ctx.globalAlpha = plate.material === "plastic" ? 0.04 : 0.14;
  ctx.fillRect(left, top, plateW, plateH);
  ctx.globalAlpha = 1;
}

/** The currents, from the stream function at the grid's nodes, the edges'
 *  included (zero there): faintly filled, and their lines drawn, which close
 *  into loops inside the plate or each tooth. */
function drawCurrents(
  ctx: CanvasRenderingContext2D,
  column: MagnetColumn,
  plate: Plate,
  fallen: number,
  speed: number,
  { plateW, plateH, left, top }: Place,
  hue: Hue,
) {
  const { scale, cell, terms } = CLOSE;
  const cols = Math.round(plateW / cell);
  const rows = Math.round(plateH / cell);
  const values: number[] = [];
  let peak = 0;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const psi = stream(
        column,
        plate,
        fallen,
        speed,
        (i * cell - plateW / 2) / scale,
        plate.height_m - (j * cell) / scale,
        terms,
      );
      values.push(psi);
      peak = Math.max(peak, Math.abs(psi));
    }
  if (!(peak > 0)) return;
  const at = (i: number, j: number) => values[j * (cols + 1) + i];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const psi = (at(i, j) + at(i + 1, j) + at(i, j + 1) + at(i + 1, j + 1)) / 4;
      ctx.fillStyle = rgba(hue(psi > 0 ? ANTICLOCKWISE_HUE : CLOCKWISE_HUE), (0.3 * Math.abs(psi)) / peak);
      ctx.fillRect(left + i * cell, top + j * cell, cell, cell);
    }
  ctx.lineWidth = 1.6;
  for (const share of LOOP_LEVELS) {
    for (const sign of [1, -1]) {
      ctx.strokeStyle = hue(sign > 0 ? ANTICLOCKWISE_HUE : CLOCKWISE_HUE);
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of contour(values, cols + 1, rows + 1, sign * share * peak)) {
        ctx.moveTo(left + x0 * cell, top + y0 * cell);
        ctx.lineTo(left + x1 * cell, top + y1 * cell);
      }
      ctx.stroke();
    }
  }
}

/** The slots, cut from the right edge to a spine at the left, and the plate's outline. */
function drawEdges(
  ctx: CanvasRenderingContext2D,
  plate: Plate,
  { plateW, plateH, left, top }: Place,
  style: CSSStyleDeclaration,
  ink: string,
) {
  const { scale } = CLOSE;
  if (plate.tooth_m > 0) {
    ctx.fillStyle = style.getPropertyValue("--bg-surface-2").trim() || "#ffffff";
    const pitch = plate.tooth_m + plate.slot_m;
    for (let y = plate.tooth_m; y + plate.slot_m <= plate.height_m; y += pitch)
      ctx.fillRect(left + 3, top + plateH - (y + plate.slot_m) * scale, plateW - 3, plate.slot_m * scale);
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  if (plate.material === "plastic") ctx.setLineDash([5, 4]);
  ctx.strokeRect(left, top, plateW, plateH);
  ctx.setLineDash([]);
}

/** One plate up close, riding along with it: the magnets' field passing behind
 *  it in bands, and its eddy currents in front, coloured by the way they turn. */
function CloseUp({
  column,
  plate,
  fallen,
  speed,
  label,
}: {
  column: MagnetColumn;
  plate: Plate;
  fallen: number;
  speed: number;
  label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hue = useChartHue();
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext?.("2d");
    if (!el || !ctx) return;
    const { width, height, scale } = CLOSE;
    const plateW = plate.width_m * scale;
    const plateH = plate.height_m * scale;
    const at: Place = { plateW, plateH, left: (width - plateW) / 2, top: (height - plateH) / 2 };
    const style = getComputedStyle(el);
    const ink = style.color || "#888888";
    ctx.clearRect(0, 0, width, height);
    drawField(ctx, column, fallen, at.top, hue);
    drawPlate(ctx, plate, at, style, ink, hue);
    drawCurrents(ctx, column, plate, fallen, speed, at, hue);
    drawEdges(ctx, plate, at, style, ink);
  }, [column, plate, fallen, speed, hue]);
  return (
    <canvas
      ref={canvas}
      width={CLOSE.width}
      height={CLOSE.height}
      role="img"
      aria-label={label}
      className={`aspect-square ${VIEW_FRAME}`}
    />
  );
}

function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const items = [
    { key: "north", hue: NORTH_HUE },
    { key: "south", hue: SOUTH_HUE },
    { key: "anticlockwise", hue: ANTICLOCKWISE_HUE },
    { key: "clockwise", hue: CLOCKWISE_HUE },
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted">
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-1">
          <span aria-hidden className="inline-block size-2 rounded-full" style={{ backgroundColor: hue(item.hue) }} />
          {t(`experiments.plates.play.legend.${item.key}`)}
        </li>
      ))}
    </ul>
  );
}

function PlatesPlay({
  column,
  plates,
  preview = false,
  paused = false,
}: { column: MagnetColumn; plates: Plate[] } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const [dropped, setDropped] = useState(false);
  const { running: on, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const [look, setLook] = useState<Kind>("copper");
  const falls = useMemo(() => plates.map((p) => fallTimeS(column, p)), [column, plates]);
  const slowest = Math.max(...falls);
  const loop = PREVIEW_HOLD_S + slowest + PREVIEW_DOWN_S;
  // Once the slowest is down there is nothing left to draw: the clock stops.
  const running = preview ? on : dropped && on && time < slowest;
  const speed = preview ? 1 : speedHere;

  useFrameLoop(running, (dt) => {
    clock.current += dt * speed;
    setTime(clock.current);
  });

  // The run's time: negative while the plates are held at the top.
  const runTime = preview ? (time % loop) - PREVIEW_HOLD_S : dropped ? time : -1;
  const states = plates.map((p, i) => (runTime >= falls[i] ? [column.drop_m, 0] : motion(column, p, runTime)));
  const lanes = <LanesView column={column} plates={plates} fallen={states.map((s) => s[0])} />;
  if (preview) return lanes;

  const chosen = KINDS.indexOf(look);
  const reset = () => {
    clock.current = 0;
    setTime(0);
    setDropped(false);
    setRunning(false);
  };
  return (
    <WidgetCard
      title={t("experiments.plates.play.title")}
      hint={t("experiments.plates.play.hint")}
      actions={
        <>
          {dropped ? (
            <>
              {time < slowest && <RunPauseButton running={on} onRunningChange={setRunning} />}
              <RestartButton onClick={reset} labels={{ restart: t("experiments.plates.play.top") }} />
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => {
                setDropped(true);
                setRunning(true);
              }}
            >
              <ArrowDown className="size-4" aria-hidden />
              {t("experiments.plates.play.drop")}
            </Button>
          )}
          {/* In the row under the drawings, which stays in sight on a phone: the close-up beside them is of this plate. */}
          <ToggleGroup
            label={t("experiments.plates.play.look")}
            size="sm"
            overflow="wrap"
            value={look}
            onChange={(v: string) => setLook(v as Kind)}
            options={KINDS.map((k) => ({ value: k, label: t(`experiments.plates.short.${k}`) }))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-4`}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2">
            <figure className="space-y-1">
              {lanes}
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.plates.play.caption", {
                  drop: formatNumber(column.drop_m * 100, 0, locale),
                  field: formatNumber(column.field_t, 2, locale),
                })}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <CloseUp
                column={column}
                plate={plates[chosen]}
                fallen={states[chosen][0]}
                speed={states[chosen][1]}
                label={t("experiments.plates.closeup", { plate: t(`experiments.plates.short.${look}`) })}
              />
              <figcaption className="text-center text-caption text-muted">
                {t(look === "plastic" ? "experiments.plates.play.none" : "experiments.plates.play.closeup_caption")}
              </figcaption>
            </figure>
          </div>
          {!dropped && (
            <p className="text-sm text-secondary" role="status">
              {t("experiments.plates.play.waiting")}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <Legend />
          <Figures
            title={t("experiments.plates.play.watch")}
            tiles={falls.map((fall, i) => ({
              key: KINDS[i],
              label: t(`experiments.plates.short.${KINDS[i]}`),
              value: Math.min(Math.max(0, runTime), fall),
              digits: 2,
              unit: "s",
            }))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
