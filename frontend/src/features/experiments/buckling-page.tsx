import { useDeferredValue, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { holdTouch } from "@/shared/ui/grab";
import { SliderField } from "@/shared/ui/slider-field";
import { svgPoint } from "@/shared/ui/svg-point";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useFrameLoop } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ENDS,
  FEWEST_PIECES,
  MOST_PIECES,
  MOST_RATIO,
  PIECES,
  criticalKg,
  criticalN,
  figures,
  gridLoadsN,
  posture,
  type Ends,
  type Posture,
  type Ruler,
} from "./simulate/buckling";
import { G } from "./simulate/constants";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing, in its own units: the ruler is drawn `LENGTH` long whatever
 *  its size (the caption gives it), its foot at `FOOT`, room above for the
 *  weights and to both sides for the bend. */
const VIEW = { left: -190, top: -24, width: 380, height: 300, length: 200, foot: 250 } as const;
/** The weights' stack at the slider's end, in drawing units, and one disc's height. */
const STACK_TALL = 60;
const DISC = 6;
/** The slider's end: the first of these round numbers (times a power of ten)
 *  at or past 1.6 times the critical load, so the critical load stands at 50
 *  to 63 % of the track and the ruler can bend far past it. */
const ROUND = [1, 1.2, 1.5, 1.6, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10];
const REACH = 1.6;
/** The preview loads the ruler to this share of the critical load and back. */
const PREVIEW_RATIO = 1.25;
const PREVIEW_LOOP_S = 8;
/** The trick's chart: loads from nothing to the slider's end. */
const CHART_STEPS = 100;
/** The grid's chart: pieces from the fewest to these. */
const CHART_PIECES = 60;
const RULER_HUE = 0;
const LEFT_HUE = 3;
const STRAIGHT_HUE = 4;

/** The load slider's end, kg, for a ruler held one way. */
function topKg(ruler: Ruler, ends: Ends): number {
  const critical = criticalKg(ruler, ends);
  const want = REACH * critical;
  const decade = 10 ** Math.floor(Math.log10(want));
  const round = ROUND.find((r) => r * decade >= want * (1 - 1e-12)) ?? 10;
  return Math.min(round * decade, MOST_RATIO * critical);
}

/** The slider's step, g: two hundred to the track. */
const stepG = (top: number) => (top * 1000) / 200;

/** A load the engine takes: at most the slider's end, never below nothing. */
const clampKg = (kg: number, ruler: Ruler, ends: Ends) => Math.max(0, Math.min(kg, topKg(ruler, ends)));

/**
 * The buckling ruler (`experiments.buckling`): a steel ruler loaded on its
 * top end, straight up to Euler's critical load and bowed past it, from the
 * browser port (`simulate/buckling.ts`, held to the engine by
 * `simulate.test.ts`). No route: the ruler comes with the defaults.
 */
export function BucklingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.buckling;
  const [build, setBuild] = useState<Ruler | null>(null);
  const ruler = build ?? data ?? null;
  const [ends, setEnds] = useState<Ends>("clamped_free");
  const [loadKg, setLoadKg] = useState(0);
  const [side, setSide] = useState<1 | -1>(1);
  const [pieces, setPieces] = useState(PIECES);
  // The critical load answers the page's question: the slider's mark, the
  // figure and Euler's in the grid wait until the ruler has buckled once.
  const held = useHeld();
  const load = (kg: number, r: Ruler = ruler!, e: Ends = ends) => {
    const next = clampKg(kg, r, e);
    setLoadKg(next);
    if (next * G > criticalN(r, e)) held.show();
  };
  // A check case's "Set it up": the exhibit's own ruler, its ends, the grid's
  // pieces and the load on top.
  useCheckSetting("buckling", (setting) => {
    if (!data) return false;
    const e = ENDS.find((x) => x === setting.ends) ?? ends;
    setBuild(null);
    setEnds(e);
    setPieces(Math.round(settingNumber(setting, "pieces", pieces)));
    load(settingNumber(setting, "load_n", loadKg * G) / G, data, e);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="buckling"
      atTheExhibit={
        <>
          <p>{t("experiments.buckling.at.ruler")}</p>
          <p>{t("experiments.buckling.at.snap")}</p>
          <p>{t("experiments.buckling.at.stiff")}</p>
        </>
      }
      whatHappens={<BucklingModel />}
      computed={<BucklingComputed />}
      sweetSpot={ruler ? <BucklingTrick ruler={ruler} ends={ends} /> : null}
    >
      {defaults.isPending || !ruler ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BucklingPlay
            ruler={ruler}
            ends={ends}
            loadKg={loadKg}
            side={side}
            held={held}
            onEnds={(e) => {
              setEnds(e);
              load(loadKg, ruler, e);
            }}
            onLoad={(kg) => load(kg)}
            onPush={() => setSide((s) => (s === 1 ? -1 : 1))}
          />
          <BucklingGrid ruler={ruler} ends={ends} pieces={pieces} held={held} onPieces={setPieces} />
          <BucklingBuild
            ruler={ruler}
            held={held}
            onChange={(r) => {
              setBuild(r);
              load(loadKg, r, ends);
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's ruler loaded past its critical load and back, again and again. */
export function BucklingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const ruler = defaults.data?.buckling;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  if (!ruler) return <PreviewPending />;
  const phase = (time % PREVIEW_LOOP_S) / PREVIEW_LOOP_S;
  const ratio = PREVIEW_RATIO * (0.5 - 0.5 * Math.cos(2 * Math.PI * phase));
  const kg = ratio * criticalKg(ruler, "clamped_free");
  return (
    <RulerView
      ruler={ruler}
      ends="clamped_free"
      shape={posture(ruler, "clamped_free", kg * G)}
      loadKg={kg}
      topKg={topKg(ruler, "clamped_free")}
    />
  );
}

/** The ruler from the side: its foot, its top's fixture, the weights on it,
 *  the line it stands on when straight, and how far it stands out. Given
 *  `onLoad`, the weights are dragged down to add more and up to take some off. */
function RulerView({
  ruler,
  ends,
  shape,
  loadKg,
  topKg: top,
  onLoad,
}: {
  ruler: Ruler;
  ends: Ends;
  shape: Posture;
  loadKg: number;
  topKg: number;
  onLoad?: (kg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const grab = useRef<{ y: number; kg: number } | null>(null);
  const scale = VIEW.length / ruler.length_m;
  const at = ([x, y]: [number, number]) => [x * scale, VIEW.foot - y * scale] as const;
  const line = shape.points.map((p) => at(p).join(",")).join(" ");
  const [tx, ty] = at(shape.top_m);
  const clampedFoot = ends !== "pinned_pinned";
  const topHeld = ends !== "clamped_free";
  const head = topHeld ? 8 : 2;
  const stack = (STACK_TALL * loadKg) / top;
  const discs = Math.ceil(stack / DISC - 1e-9);
  // Where the ruler stands out furthest, for the measure across.
  const far = shape.points.reduce((best, p) => (Math.abs(p[0]) > Math.abs(best[0]) ? p : best), shape.points[0]);
  const [fx, fy] = at(far);
  const pointerY = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    return p ? p[1] : e.clientY;
  };
  return (
    <svg
      ref={svg}
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      role={onLoad ? "group" : "img"}
      aria-label={t("experiments.buckling.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onLoad ? "select-none" : ""}`}
      onPointerMove={(e) => {
        const g = grab.current;
        if (!g || !onLoad) return;
        // Down adds weight: twice the full stack's height spans the slider's
        // whole track, so a finger has room to set it finely.
        onLoad(g.kg + ((pointerY(e) - g.y) * top) / (2 * STACK_TALL));
      }}
      onPointerUp={() => {
        grab.current = null;
      }}
      onPointerCancel={() => {
        grab.current = null;
      }}
    >
      {/* The bench, and the line the ruler stands on while straight. */}
      <rect x={-70} y={VIEW.foot + 12} width={140} height={10} className="fill-current" fillOpacity={0.35} />
      <line
        x1={0}
        y1={VIEW.foot}
        x2={0}
        y2={VIEW.foot - VIEW.length - 12}
        stroke="currentColor"
        strokeDasharray="3 4"
        vectorEffect="non-scaling-stroke"
      />
      {clampedFoot ? (
        <g className="fill-current" fillOpacity={0.55}>
          <rect x={-12} y={VIEW.foot - 14} width={9} height={26} />
          <rect x={3} y={VIEW.foot - 14} width={9} height={26} />
        </g>
      ) : (
        <g className="fill-current" fillOpacity={0.55}>
          <polygon points={`0,${VIEW.foot} -10,${VIEW.foot + 12} 10,${VIEW.foot + 12}`} />
        </g>
      )}
      {topHeld && (
        // The guide the top end slides down in, held sideways.
        <g stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
          <line x1={-11} y1={VIEW.foot - VIEW.length - 22} x2={-11} y2={ty + 10} />
          <line x1={11} y1={VIEW.foot - VIEW.length - 22} x2={11} y2={ty + 10} />
        </g>
      )}
      <polyline
        points={line}
        fill="none"
        stroke={hue(RULER_HUE)}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {!clampedFoot && <circle cx={0} cy={VIEW.foot} r={3.5} className="fill-current text-primary" />}
      {topHeld &&
        (ends === "clamped_clamped" ? (
          <rect x={-9} y={ty - head} width={18} height={head + 8} className="fill-current" fillOpacity={0.55} />
        ) : (
          <>
            <rect x={-9} y={ty - head - 3} width={18} height={head} className="fill-current" fillOpacity={0.55} />
            <circle cx={tx} cy={ty} r={3.5} className="fill-current text-primary" />
          </>
        ))}
      {/* The dish on the top end and the weights on it: the hand takes them here. */}
      <g
        ref={onLoad ? holdTouch : undefined}
        className={onLoad ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onLoad) return;
          e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
          grab.current = { y: pointerY(e), kg: loadKg };
        }}
      >
        <rect x={tx - 16} y={ty - head - 3 - 2} width={32} height={2.5} className="fill-current text-primary" />
        {Array.from({ length: discs }, (_, i) => {
          const bottom = ty - head - 5 - i * DISC;
          const tall = Math.min(DISC, stack - i * DISC);
          return (
            <rect
              key={i}
              x={tx - 13}
              y={bottom - tall + 0.6}
              width={26}
              height={Math.max(0.5, tall - 1.2)}
              rx={1.5}
              className="fill-current text-secondary"
              fillOpacity={0.75}
            />
          );
        })}
        {/* A larger target than the dish, for a finger. */}
        <rect x={tx - 22} y={ty - head - 12 - STACK_TALL} width={44} height={STACK_TALL + 14} fill="transparent" />
      </g>
      <text x={tx + 18} y={ty - head - 8} fontSize={11} className="fill-current text-primary">
        {`${formatNumber(loadKg * 1000, 0, locale)} g`}
      </text>
      {shape.bowed && Math.abs(fx) > 4 && (
        <g className="text-brand">
          <line
            x1={0}
            y1={fy}
            x2={fx}
            y2={fy}
            stroke="currentColor"
            strokeDasharray="2 3"
            vectorEffect="non-scaling-stroke"
          />
          <text
            x={fx / 2}
            y={fy + 14}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >{`${formatNumber(shape.sideways_m * 100, 1, locale)} cm`}</text>
        </g>
      )}
    </svg>
  );
}

function BucklingPlay({
  ruler,
  ends,
  loadKg,
  side,
  held,
  onEnds,
  onLoad,
  onPush,
}: {
  ruler: Ruler;
  ends: Ends;
  loadKg: number;
  side: 1 | -1;
  held: Held;
  onEnds: (ends: Ends) => void;
  onLoad: (kg: number) => void;
  onPush: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const top = topKg(ruler, ends);
  const critical = criticalKg(ruler, ends);
  // A weight dragged along asks for a new shape at every notch: the drag
  // must not wait for each.
  const shownKg = useDeferredValue(loadKg);
  const shape = useMemo(() => posture(ruler, ends, shownKg * G, side), [ruler, ends, shownKg, side]);
  return (
    <WidgetCard
      title={t("experiments.buckling.play.title")}
      hint={t("experiments.buckling.play.hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" disabled={!shape.bowed} onClick={onPush}>
            {t("experiments.buckling.play.push")}
          </Button>
          <Button variant="secondary" size="sm" disabled={loadKg === 0} onClick={() => onLoad(0)}>
            {t("experiments.buckling.play.unload")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.buckling.play.ends")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={ends}
            onChange={(v: Ends) => onEnds(v)}
            options={ENDS.map((v) => ({ value: v, label: t(`experiments.buckling.ends.${v}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RulerView ruler={ruler} ends={ends} shape={shape} loadKg={shownKg} topKg={top} onLoad={onLoad} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.buckling.play.caption", {
                length: formatNumber(ruler.length_m * 100, 0, locale),
                width: formatNumber(ruler.width_m * 1000, 0, locale),
                thickness: formatNumber(ruler.thickness_m * 1000, 1, locale),
              })}
            </figcaption>
          </figure>
          <p className={`text-sm font-medium ${shape.bowed ? "text-danger" : "text-primary"}`} role="status">
            {shape.bowed
              ? t("experiments.buckling.play.bowed", { cm: formatNumber(shape.sideways_m * 100, 1, locale) })
              : t("experiments.buckling.play.straight")}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.buckling.play.load")}
            unit="g"
            value={loadKg * 1000}
            min={0}
            max={top * 1000}
            step={stepG(top)}
            digits={0}
            hint={t("experiments.buckling.play.load_hint")}
            marks={held.shown ? [{ value: critical * 1000, label: t("experiments.buckling.play.mark") }] : undefined}
            onChange={(g) => onLoad(g / 1000)}
          />
          <Figures
            tiles={[
              {
                key: "critical",
                label: t("experiments.buckling.figures.critical"),
                value: critical * 1000,
                digits: 0,
                unit: "g",
                held: !held.shown,
              },
              {
                key: "ratio",
                label: t("experiments.buckling.figures.ratio"),
                value: shape.ratio * 100,
                digits: 0,
                unit: "%",
                held: !held.shown,
              },
              {
                key: "sideways",
                label: t("experiments.buckling.figures.sideways"),
                value: shape.sideways_m * 100,
                digits: 1,
                unit: "cm",
              },
              {
                key: "drop",
                label: t("experiments.buckling.figures.drop"),
                value: shape.drop_m * 100,
                digits: 1,
                unit: "cm",
              },
            ]}
          />
          <HeldAnswer held={held}>{null}</HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The critical load as the grid's smallest eigenvalue, against Euler's. */
function BucklingGrid({
  ruler,
  ends,
  pieces,
  held,
  onPieces,
}: {
  ruler: Ruler;
  ends: Ends;
  pieces: number;
  held: Held;
  onPieces: (pieces: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shownPieces = useDeferredValue(pieces);
  const [first, second] = useMemo(() => gridLoadsN(ruler, ends, shownPieces, 2), [ruler, ends, shownPieces]);
  const euler = criticalN(ruler, ends);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_PIECES - FEWEST_PIECES + 1 }, (_, i) => {
        const n = FEWEST_PIECES + i;
        return { n, share: (gridLoadsN(ruler, ends, n, 1)[0] / criticalN(ruler, ends)) * 100 };
      }),
    [ruler, ends],
  );
  return (
    <WidgetCard title={t("experiments.buckling.grid.title")} hint={t("experiments.buckling.grid.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <SliderField
            label={t("experiments.buckling.grid.pieces")}
            unit=""
            value={pieces}
            min={FEWEST_PIECES}
            max={MOST_PIECES}
            step={1}
            digits={0}
            hint={t("experiments.buckling.grid.pieces_hint")}
            onChange={(n) => onPieces(Math.max(FEWEST_PIECES, Math.min(MOST_PIECES, Math.round(n))))}
          />
          <Figures
            tiles={[
              {
                key: "first",
                label: t("experiments.buckling.grid.first"),
                value: (first / G) * 1000,
                digits: 1,
                unit: "g",
              },
              {
                key: "euler",
                label: t("experiments.buckling.grid.euler"),
                value: (euler / G) * 1000,
                digits: 1,
                unit: "g",
                held: !held.shown,
              },
              {
                key: "gap",
                label: t("experiments.buckling.grid.gap"),
                value: ((euler - first) / euler) * 100,
                digits: 4,
                unit: "%",
              },
              {
                key: "second",
                label: t("experiments.buckling.grid.second"),
                value: second / first,
                digits: 3,
                unit: "×",
              },
            ]}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-sm text-secondary">{t("experiments.buckling.grid.chart_hint")}</p>
          <SeriesChart
            rows={rows}
            series={[{ key: "share", label: t("experiments.buckling.grid.chart_share"), color: hue(RULER_HUE) }]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.buckling.grid.chart_share")} (%)`,
                format: (v) => formatNumber(v, 1, locale),
              },
            ]}
            references={[{ value: 100, tone: "muted" as const }]}
            x={{
              key: "n",
              title: t("experiments.buckling.grid.pieces"),
              format: (v) => formatNumber(v, 0, locale),
            }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Change the exhibit: the ruler's size; the steel stays. */
function BucklingBuild({ ruler, held, onChange }: { ruler: Ruler; held: Held; onChange: (ruler: Ruler) => void }) {
  const { t } = useTranslation();
  const f = figures(ruler);
  return (
    <WidgetCard title={t("experiments.buckling.change.title")} hint={t("experiments.buckling.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.buckling.change.length")}
          unit="cm"
          value={ruler.length_m * 100}
          min={10}
          max={50}
          step={1}
          digits={0}
          hint={t("experiments.buckling.change.length_hint")}
          onChange={(cm) => onChange({ ...ruler, length_m: Math.round(cm) / 100 })}
        />
        <SliderField
          label={t("experiments.buckling.change.width")}
          unit="mm"
          value={ruler.width_m * 1000}
          min={10}
          max={40}
          step={1}
          digits={0}
          hint={t("experiments.buckling.change.width_hint")}
          onChange={(mm) => onChange({ ...ruler, width_m: Math.round(mm) / 1000 })}
        />
        <SliderField
          label={t("experiments.buckling.change.thickness")}
          unit="mm"
          value={ruler.thickness_m * 1000}
          min={0.3}
          max={2}
          step={0.1}
          digits={1}
          hint={t("experiments.buckling.change.thickness_hint")}
          onChange={(mm) => onChange({ ...ruler, thickness_m: Math.round(mm * 10) / 10000 })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "moment",
            label: t("experiments.buckling.change.moment"),
            value: f.second_moment_m4 * 1e12,
            digits: 2,
            unit: "mm⁴",
          },
          {
            key: "stiffness",
            label: t("experiments.buckling.change.stiffness"),
            value: f.stiffness_n_m2,
            digits: 3,
            unit: "N·m²",
          },
          ...ENDS.map((e, i) => ({
            key: e,
            label: t(`experiments.buckling.ends.${e}`),
            value: f.critical_kg[i] * 1000,
            digits: 0,
            unit: "g",
            held: !held.shown,
          })),
        ]}
      />
    </WidgetCard>
  );
}

function BucklingModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.buckling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.buckling.model.intro")}</p>
      <p>{t("experiments.buckling.model.balance")}</p>
      <Equation
        tex={String.raw`P_\text{cr} = \frac{\pi^2 E I}{(K L)^2}`}
        reads={t("experiments.buckling.model.euler")}
        symbols={[
          { tex: String.raw`P_\text{cr}`, meaning: s("p_cr"), unit: "N" },
          { tex: "E", meaning: s("e"), unit: "Pa" },
          { tex: "I", meaning: s("i"), unit: "m⁴" },
          { tex: "K", meaning: s("k_factor"), unit: "1" },
          { tex: "L", meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{t("experiments.buckling.model.factor")}</p>
      <Equation
        tex={String.raw`I = \frac{b\,h^3}{12}`}
        reads={t("experiments.buckling.model.moment")}
        symbols={[
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.buckling.model.beyond")}</p>
      <Equation
        tex={String.raw`\frac{P}{P_\text{cr}} = \left(\frac{2\,K(k)}{\pi}\right)^2, \qquad k = \sin\frac{\alpha}{2}`}
        reads={t("experiments.buckling.model.elastica")}
        symbols={[
          { tex: "P", meaning: s("p"), unit: "N" },
          { tex: "K(k)", meaning: s("k_integral"), unit: "1" },
          { tex: "k", meaning: s("k_modulus"), unit: "1" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
    </>
  );
}

function BucklingComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.buckling.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.buckling.computed.system")}</p>
      <Equation
        tex={String.raw`E I\,\frac{d^4 w}{dx^4} + P\,\frac{d^2 w}{dx^2} = 0`}
        reads={t("experiments.buckling.computed.beam")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "EI", meaning: s("ei"), unit: "N·m²" },
          { tex: "P", meaning: s("p"), unit: "N" },
        ]}
      />
      <p>{t("experiments.buckling.computed.grid")}</p>
      <Equation
        tex={String.raw`A\,\mathbf{w} = P\,B\,\mathbf{w}`}
        reads={t("experiments.buckling.computed.matrix")}
        symbols={[
          { tex: String.raw`\mathbf{w}`, meaning: s("w_nodes"), unit: "m" },
          { tex: "A", meaning: s("a_matrix"), unit: "N·m" },
          { tex: "B", meaning: s("b_matrix"), unit: "1/m" },
          { tex: "P", meaning: s("p"), unit: "N" },
        ]}
      />
      <p>{t("experiments.buckling.computed.gap")}</p>
      <p>{t("experiments.buckling.computed.elastica")}</p>
      <p>{t("experiments.buckling.computed.left_out")}</p>
    </>
  );
}

function BucklingTrick({ ruler, ends }: { ruler: Ruler; ends: Ends }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = topKg(ruler, ends);
  const critical = criticalKg(ruler, ends);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_STEPS + 1 }, (_, i) => {
        const kg = (top * i) / CHART_STEPS;
        const out = posture(ruler, ends, kg * G).sideways_m * 100;
        return { g: kg * 1000, right: out, left: -out, straight: 0 };
      }),
    [ruler, ends, top],
  );
  return (
    <>
      <p>{t("experiments.buckling.sweet.straight")}</p>
      <p>{t("experiments.buckling.sweet.far")}</p>
      <p className="text-sm text-secondary">{t("experiments.buckling.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "right", label: t("experiments.buckling.sweet.right"), color: hue(RULER_HUE) },
          { key: "left", label: t("experiments.buckling.sweet.left"), color: hue(LEFT_HUE) },
          {
            key: "straight",
            label: t("experiments.buckling.sweet.straight_line"),
            color: hue(STRAIGHT_HUE),
            dashed: true,
          },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.buckling.sweet.sideways")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        references={[{ axis: "x", value: critical * 1000, label: t("experiments.buckling.play.mark") }]}
        x={{
          key: "g",
          title: `${t("experiments.buckling.play.load")} (g)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <p>{t("experiments.buckling.sweet.stiff")}</p>
    </>
  );
}
