import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { AlertBanner, Button, LoadingState, Switch } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { holdTouch } from "@/shared/ui/grab";
import { SliderField } from "@/shared/ui/slider-field";
import { svgPoint } from "@/shared/ui/svg-point";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useFrameLoop } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { LINE_SHARE, darkBandsM, figures, gradient, spacingM, type Moire } from "./simulate/moire";
import { degrees, radians } from "./simulate/python";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing: the bottom sheet, a square 44 mm across, ten units to the millimetre. */
const VIEW = { mm: 44, scale: 10 } as const;
const SIZE = VIEW.mm * VIEW.scale;
const MID = SIZE / 2;
/** The top sheet, a disc: its knob near the rim turns it, the grip at its middle slides it. */
const DISC = { mm: 18, knobMm: 16, knob: 11, grip: 13 } as const;
/** How far the top sheet's middle may be slid from the bottom one's, each way, mm: its rim stays on the drawing. */
const SLIDE_MM = 3.5;
/** The dark bands are drawn within this reach of the bottom sheet's middle: the disc's farthest point. */
const REACH_M = 0.022;
/** The page's dials: the turn either way, and the spacings, where moirés of higher order stay faint. */
const ANGLE_MAX_DEG = 20;
const PERIOD_MM = { min: 0.8, max: 1.25 } as const;
const SLIDE_RANGE_MM = 2;
/** A light box: bright in either appearance, as at the exhibit. */
const LIGHT_BOX = "#f6f3ea";
const INK = "#14171f";
const SHEET = "#5b8def";
const KNOB = "#e0a030";
const BANDS = "#d9480f";
/** The preview turns the top sheet a few degrees either way about the exhibit's turn, s and °. */
const PREVIEW = { periodS: 10, swingDeg: 2.5 } as const;
/** The trick's chart: the band spacing over these turns, °. */
const CHART = { fromDeg: 1, toDeg: ANGLE_MAX_DEG, stepDeg: 0.05 } as const;
const SPACING_HUE = 0;

const mm = (m: number) => m * 1e3;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A place on the sheets (m, y up) in the drawing's units (y down). */
const toView = (x: number, y: number): [number, number] => [MID + mm(x) * VIEW.scale, MID - mm(y) * VIEW.scale];
/** How far the top sheet's middle lies across its own lines, m. */
const slideOf = (s: Moire) => s.x_m * Math.cos(radians(s.angle_deg)) + s.y_m * Math.sin(radians(s.angle_deg));
/** The top sheet's middle kept on the drawing, to a micrometre. */
const placed = (s: Moire, x: number, y: number): Moire => {
  const keep = (v: number) => Math.round(clamp(v, -SLIDE_MM / 1e3, SLIDE_MM / 1e3) * 1e6) / 1e6;
  return { ...s, x_m: keep(x), y_m: keep(y) };
};

/**
 * Moiré (`experiments.moire`): two sheets of fine lines on a light box, the
 * top one turned and slid by the reader, and where the dark bands should lie,
 * from the browser port (`simulate/moire.ts`, held to the engine by
 * `simulate.test.ts`). No route: the sheets come with the defaults.
 */
export function MoirePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.moire;
  const [built, setSheets] = useState<Moire | null>(null);
  const held = useHeld();
  const sheets = built ?? data ?? null;
  return (
    <ExhibitFrame
      exhibit="moire"
      atTheExhibit={
        <>
          <p>{t("experiments.moire.at.sheets")}</p>
          <p>{t("experiments.moire.at.turn")}</p>
          <p>{t("experiments.moire.at.slide")}</p>
        </>
      }
      whatHappens={<MoireModel />}
      computed={<MoireComputed />}
      sweetSpot={
        sheets ? <MoireTrick sheets={sheets} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !sheets ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MoirePlay sheets={sheets} onSheets={setSheets} held={held} />
          <MoireBuild sheets={sheets} onChange={setSheets} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The top sheet turning a little either way: the bands swing round and crowd together. */
export function MoirePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.moire;
  return data ? <MoirePlay sheets={data} preview paused={paused} /> : <PreviewPending />;
}

type Hold = { kind: "turn" } | { kind: "slide"; from: [number, number]; start: Moire };

/**
 * The two sheets on the light box: the bottom one's lines up the page, the top
 * one a disc turned and slid over it, and, if asked, dashed where the dark
 * bands' middles should lie. Given `onTurn` and `onSlide`, its knob turns it
 * and its middle (or, with a mouse, anywhere on it) slides it. The lines are
 * drawn as they are; the bands are what the eye makes of them.
 */
function SheetsView({
  sheets,
  predicted,
  onTurn,
  onSlide,
}: {
  sheets: Moire;
  predicted: boolean;
  onTurn?: (deg: number) => void;
  onSlide?: (next: Moire) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const clip = `${id}-disc`;
  const holding = useRef<Hold | null>(null);
  const [held, setHeld] = useState<Hold["kind"] | null>(null);
  const [cx, cy] = toView(sheets.x_m, sheets.y_m);
  const r = DISC.mm * VIEW.scale;
  const theta = radians(sheets.angle_deg);
  const a1 = mm(sheets.period_m) * VIEW.scale;
  const a2 = mm(sheets.top_period_m) * VIEW.scale;
  const bottom = Array.from(
    { length: 2 * Math.ceil(MID / a1) + 3 },
    (_, k) => MID + (k - Math.ceil(MID / a1) - 1) * a1,
  );
  const top = Array.from({ length: 2 * Math.ceil(r / a2) + 3 }, (_, k) => (k - Math.ceil(r / a2) - 1) * a2);
  const knob: [number, number] = [
    cx - DISC.knobMm * VIEW.scale * Math.sin(theta),
    cy - DISC.knobMm * VIEW.scale * Math.cos(theta),
  ];
  const bands = useMemo(() => {
    if (!predicted) return [];
    const [gx, gy] = gradient(sheets);
    const g = Math.hypot(gx, gy);
    // Along the band, across G; long enough to cross the disc wherever it lies.
    const [ux, uy] = [-gy / g, gx / g];
    const long = 2 * REACH_M;
    return darkBandsM(sheets, REACH_M).map((p) => {
      const [x, y] = [(p * gx) / g, (p * gy) / g];
      return [...toView(x - long * ux, y - long * uy), ...toView(x + long * ux, y + long * uy)];
    });
  }, [sheets, predicted]);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const hold = holding.current;
    const p = svgPoint(svg, clientX, clientY);
    if (!hold || !p) return;
    if (hold.kind === "turn") {
      const deg = degrees(Math.atan2(-(p[0] - cx), cy - p[1]));
      onTurn?.(Math.round(clamp(deg, -ANGLE_MAX_DEG, ANGLE_MAX_DEG) * 10) / 10);
    } else {
      const dx = (p[0] - hold.from[0]) / VIEW.scale / 1e3;
      const dy = -(p[1] - hold.from[1]) / VIEW.scale / 1e3;
      onSlide?.(placed(hold.start, hold.start.x_m + dx, hold.start.y_m + dy));
    }
  };
  const grab = (kind: Hold["kind"], e: PointerEvent<SVGElement>, body = false) => {
    // A finger on the sheet away from its grip scrolls the page: on a phone
    // the disc is most of the drawing.
    if (body && e.pointerType === "touch") return;
    const svg = (e.currentTarget as SVGElement).ownerSVGElement;
    const p = svg ? svgPoint(svg, e.clientX, e.clientY) : null;
    if (!svg || !p || (kind === "turn" ? !onTurn : !onSlide)) return;
    e.stopPropagation();
    svg.setPointerCapture?.(e.pointerId);
    holding.current = kind === "turn" ? { kind } : { kind, from: p, start: sheets };
    setHeld(kind);
  };
  const release = () => {
    holding.current = null;
    setHeld(null);
  };
  const live = !!onTurn;
  const lineWidth = (a: number) => LINE_SHARE * a;
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={t("experiments.moire.view")}
      className={`aspect-square w-full rounded-lg border border-subtle ${live ? "select-none" : ""}`}
      style={{ background: LIGHT_BOX }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) follow(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      {bottom.map((x) => (
        <rect key={x} x={x - lineWidth(a1) / 2} y={0} width={lineWidth(a1)} height={SIZE} fill={INK} />
      ))}
      <g
        onPointerDown={(e: PointerEvent<SVGGElement>) => grab("slide", e, true)}
        className={live ? (held === "slide" ? "cursor-grabbing" : "cursor-grab") : undefined}
      >
        <circle cx={cx} cy={cy} r={r} fill={SHEET} fillOpacity={0.12} />
        <g clipPath={`url(#${clip})`}>
          <g transform={`translate(${cx} ${cy}) rotate(${-sheets.angle_deg})`}>
            {top.map((x) => (
              <rect key={x} x={x - lineWidth(a2) / 2} y={-r} width={lineWidth(a2)} height={2 * r} fill={INK} />
            ))}
          </g>
        </g>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={SHEET} strokeWidth={2} />
      </g>
      {bands.length > 0 && (
        <g clipPath={`url(#${clip})`} data-testid="moire-bands">
          {bands.map(([x1, y1, x2, y2]) => (
            <line
              key={`${x1}-${y1}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={BANDS}
              strokeWidth={3}
              strokeDasharray="12 8"
            />
          ))}
        </g>
      )}
      <g
        ref={live ? holdTouch : undefined}
        data-testid="moire-grip"
        onPointerDown={(e: PointerEvent<SVGGElement>) => grab("slide", e)}
        className={live ? (held === "slide" ? "cursor-grabbing" : "cursor-grab") : undefined}
      >
        <circle cx={cx} cy={cy} r={DISC.grip} fill={LIGHT_BOX} fillOpacity={0.9} stroke={SHEET} strokeWidth={2.5} />
        <path
          d={`M${cx - 7} ${cy}h14M${cx} ${cy - 7}v14`}
          stroke={SHEET}
          strokeWidth={2.5}
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <circle
        ref={live ? holdTouch : undefined}
        data-testid="moire-knob"
        cx={knob[0]}
        cy={knob[1]}
        r={DISC.knob}
        fill={KNOB}
        stroke={INK}
        strokeWidth={2}
        onPointerDown={(e: PointerEvent<SVGCircleElement>) => grab("turn", e)}
        className={live ? (held === "turn" ? "cursor-grabbing" : "cursor-grab") : undefined}
      />
    </svg>
  );
}

function MoirePlay({
  sheets,
  onSheets,
  held,
  preview = false,
  paused = false,
}: { sheets: Moire; onSheets?: (next: Moire) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [predicted, setPredicted] = useState(false);
  // A check case's "Set it up": the two spacings, the turn, the top sheet's middle.
  useCheckSetting("moire", (setting) => {
    if (preview) return false;
    onSheets?.({
      period_m: settingNumber(setting, "period_m", sheets.period_m),
      top_period_m: settingNumber(setting, "top_period_m", sheets.top_period_m),
      angle_deg: settingNumber(setting, "angle_deg", sheets.angle_deg),
      x_m: settingNumber(setting, "x_m", sheets.x_m),
      y_m: settingNumber(setting, "y_m", sheets.y_m),
    });
    return true;
  });
  const [time, setTime] = useState(0);
  // Only a preview runs a clock; on the page the reader turns the sheet.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  if (preview) {
    const swing = PREVIEW.swingDeg * Math.sin((2 * Math.PI * time) / PREVIEW.periodS);
    return <SheetsView sheets={{ ...sheets, angle_deg: sheets.angle_deg + swing }} predicted={false} />;
  }

  const shown = figures(sheets);
  const slid = (next: Moire) => {
    onSheets?.(next);
    held?.show();
  };
  const slide = slideOf(sheets);
  const tiles: Tile[] = [
    {
      key: "spacing",
      label: t("experiments.moire.figures.spacing"),
      value: shown.spacing_m === null ? null : mm(shown.spacing_m),
      digits: 1,
      unit: "mm",
    },
    { key: "angle", label: t("experiments.moire.figures.angle"), value: shown.bands_deg, digits: 1, unit: "°" },
    {
      key: "speedup",
      label: t("experiments.moire.figures.speedup"),
      value: shown.speedup,
      digits: 1,
      unit: "×",
      held: held ? !held.shown : false,
    },
  ];
  return (
    <WidgetCard title={t("experiments.moire.play.title")} hint={t("experiments.moire.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.moire.play.angle")}
            unit="°"
            value={sheets.angle_deg}
            min={-ANGLE_MAX_DEG}
            max={ANGLE_MAX_DEG}
            step={0.1}
            digits={1}
            hint={t("experiments.moire.play.angle_hint")}
            onChange={(v) => onSheets?.({ ...sheets, angle_deg: clamp(v, -90, 90) })}
          />
          <SliderField
            label={t("experiments.moire.play.slide")}
            unit="mm"
            value={mm(slide)}
            min={-SLIDE_RANGE_MM}
            max={SLIDE_RANGE_MM}
            step={0.01}
            digits={2}
            hint={t("experiments.moire.play.slide_hint")}
            onChange={(v) => {
              const by = v / 1e3 - slide;
              const theta = radians(sheets.angle_deg);
              slid(placed(sheets, sheets.x_m + by * Math.cos(theta), sheets.y_m + by * Math.sin(theta)));
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            <SheetsView
              sheets={sheets}
              predicted={predicted}
              onTurn={(deg) => onSheets?.({ ...sheets, angle_deg: deg })}
              onSlide={slid}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moire.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Switch
            label={t("experiments.moire.play.predicted")}
            description={t("experiments.moire.play.predicted_hint")}
            checked={predicted}
            onCheckedChange={setPredicted}
          />
          <Button variant="secondary" size="sm" onClick={() => onSheets?.({ ...sheets, x_m: 0, y_m: 0 })}>
            {t("experiments.moire.play.back")}
          </Button>
          <p className="text-sm font-medium text-primary" role="status">
            {shown.spacing_m === null
              ? t("experiments.moire.play.status_none")
              : t("experiments.moire.play.status_bands", { spacing: formatNumber(mm(shown.spacing_m), 1, locale) })}
          </p>
          {shown.spacing_m !== null && !shown.broad && (
            <AlertBanner tone="info">{t("experiments.moire.play.narrow")}</AlertBanner>
          )}
          {held && shown.spacing_m !== null && shown.speedup !== null && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">
                {t("experiments.moire.play.speedup", {
                  line: formatNumber(mm(sheets.top_period_m), 2, locale),
                  spacing: formatNumber(mm(shown.spacing_m), 1, locale),
                  speedup: formatNumber(shown.speedup, 1, locale),
                })}
              </p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

function MoireBuild({ sheets, onChange }: { sheets: Moire; onChange: (next: Moire) => void }) {
  const { t } = useTranslation();
  // The engine takes 0.1 to 10 mm; the sliders keep to where moirés of higher order stay faint.
  const period = (v: number) => clamp(v, 0.1, 10) / 1e3;
  return (
    <WidgetCard title={t("experiments.moire.change.title")} hint={t("experiments.moire.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.moire.change.bottom")}
          unit="mm"
          value={mm(sheets.period_m)}
          min={PERIOD_MM.min}
          max={PERIOD_MM.max}
          step={0.01}
          digits={2}
          hint={t("experiments.moire.change.bottom_hint")}
          onChange={(v) => onChange({ ...sheets, period_m: period(v) })}
        />
        <SliderField
          label={t("experiments.moire.change.top")}
          unit="mm"
          value={mm(sheets.top_period_m)}
          min={PERIOD_MM.min}
          max={PERIOD_MM.max}
          step={0.01}
          digits={2}
          hint={t("experiments.moire.change.top_hint")}
          onChange={(v) => onChange({ ...sheets, top_period_m: period(v) })}
        />
      </div>
    </WidgetCard>
  );
}

function MoireModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.moire.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.moire.model.intro")}</p>
      <Equation
        tex={String.raw`\delta = \frac{x}{a_1} - \frac{x'}{a_2}`}
        reads={t("experiments.moire.model.shift")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta") },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "x'", meaning: s("xp"), unit: "mm" },
          { tex: "a_1", meaning: s("a1"), unit: "mm" },
          { tex: "a_2", meaning: s("a2"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`T = \tfrac12 - \left|\delta - n\right|`}
        reads={t("experiments.moire.model.light")}
        symbols={[
          { tex: "T", meaning: s("t") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`D = \frac{a_1 a_2}{\sqrt{a_1^2 + a_2^2 - 2 a_1 a_2 \cos\theta}}`}
        reads={t("experiments.moire.model.spacing")}
        symbols={[
          { tex: "D", meaning: s("d"), unit: "mm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`D = \frac{a}{2\sin(\theta/2)}\ \ (a_1 = a_2 = a), \qquad \frac{1}{D} = \left|\frac{1}{a_1} - \frac{1}{a_2}\right|\ \ (\theta = 0)`}
        reads={t("experiments.moire.model.special")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "mm" },
          { tex: String.raw`1/a_1,\ 1/a_2`, meaning: s("per_m"), unit: "1/m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{v_B}{v_F} = \frac{D}{a_2}`}
        reads={t("experiments.moire.model.speedup")}
        symbols={[
          { tex: "v_B", meaning: s("vb"), unit: "mm/s" },
          { tex: "v_F", meaning: s("vf"), unit: "mm/s" },
        ]}
      />
    </>
  );
}

/** The band spacing against the turn for the reader's two sheets, the turn now marked. */
function MoireTrick({ sheets }: { sheets: Moire }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const count = Math.round((CHART.toDeg - CHART.fromDeg) / CHART.stepDeg);
    return Array.from({ length: count + 1 }, (_, k) => {
      const deg = CHART.fromDeg + k * CHART.stepDeg;
      const d = spacingM({ ...sheets, angle_deg: deg });
      return d === null ? { deg } : { deg, spacing: mm(d) };
    });
  }, [sheets]);
  const now = Math.abs(sheets.angle_deg);
  return (
    <>
      <p>{t("experiments.moire.sweet.bands")}</p>
      <p>{t("experiments.moire.sweet.beats")}</p>
      <p>{t("experiments.moire.sweet.speedup")}</p>
      <p className="text-sm text-secondary">{t("experiments.moire.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "spacing", label: t("experiments.moire.chart.spacing"), color: hue(SPACING_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.moire.chart.spacing")} (mm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "deg",
          title: `${t("experiments.moire.chart.angle")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={
          now >= CHART.fromDeg && now <= CHART.toDeg
            ? [{ axis: "x", value: now, label: t("experiments.moire.chart.now") }]
            : []
        }
      />
    </>
  );
}

function MoireComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.moire.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
